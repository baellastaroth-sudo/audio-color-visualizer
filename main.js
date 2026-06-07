// main.js - Punto de entrada, reproducción y animación en tiempo real

document.addEventListener('DOMContentLoaded', () => {
    
    // Elementos del DOM
    const fileInput = document.getElementById('audioFile');
    const fileNameSpan = document.getElementById('fileName');
    const statusMessage = document.getElementById('statusMessage');
    const btnPlay = document.getElementById('btnPlay');
    const btnPause = document.getElementById('btnPause');
    const btnStop = document.getElementById('btnStop');
    const progressBar = document.getElementById('progressBar');
    const timeCurrent = document.getElementById('timeCurrent');
    const timeTotal = document.getElementById('timeTotal');
    const liveStats = document.getElementById('liveStats');
    const staticStats = document.getElementById('staticStats');
    
    let selectedFile = null;
    let animationId = null;
    let fullAnalysisResults = [];
    let fullColors = [];
    
    // Inicializar visualizador
    Visualizer.init();
    Visualizer.showLiveMode(false);
    
    // ============ FUNCIONES AUXILIARES ============
    
    function formatTime(seconds) {
        if (isNaN(seconds) || seconds < 0) return '00:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    
    function updateButtonsState(playing, paused) {
        if (!selectedFile) {
            btnPlay.disabled = true;
            btnPause.disabled = true;
            btnStop.disabled = true;
            progressBar.disabled = true;
            btnPlay.classList.remove('playing', 'paused');
            return;
        }
        
        if (playing) {
            btnPlay.disabled = true;
            btnPause.disabled = false;
            btnStop.disabled = false;
            progressBar.disabled = false;
            btnPlay.classList.add('playing');
            btnPlay.classList.remove('paused');
        } else if (paused) {
            btnPlay.disabled = false;
            btnPause.disabled = true;
            btnStop.disabled = false;
            progressBar.disabled = false;
            btnPlay.classList.add('paused');
            btnPlay.classList.remove('playing');
        } else {
            btnPlay.disabled = false;
            btnPause.disabled = true;
            btnStop.disabled = true;
            progressBar.disabled = true;
            btnPlay.classList.remove('playing', 'paused');
        }
    }
    
    /**
     * Análisis completo (2000 segmentos)
     */
    function performFullAnalysis() {
        const audioData = AudioPlayer.getAudioData();
        if (!audioData) return { results: [], colors: [] };
        
        const sampleRate = AudioPlayer.getSampleRate();
        
        const numSegments = 2000;
        const samplesPerSegment = Math.floor(audioData.length / numSegments);
        
        fullAnalysisResults = [];
        
        for (let i = 0; i < numSegments; i++) {
            const start = i * samplesPerSegment;
            const end = Math.min(start + samplesPerSegment, audioData.length);
            const segment = audioData.slice(start, end);
            
            const dominantFreq = AudioAnalyzer.findDominantFrequency(segment, sampleRate);
            const registro = AudioAnalyzer.classifyRegister(dominantFreq);
            
            fullAnalysisResults.push({
                segmentIndex: i,
                dominantFrequency: dominantFreq,
                registro: registro
            });
        }
        
        fullColors = ColorMapper.mapToColors(fullAnalysisResults);
        return { results: fullAnalysisResults, colors: fullColors };
    }
    
    // ============ ANIMACIÓN EN TIEMPO REAL (200 BARRAS) ============
    
    function startRealTimeAnimation() {
        Visualizer.showLiveMode(true);
        
        function animate() {
            if (!AudioPlayer.isPlaying) {
                // Última actualización
                updateRealTimeDisplay();
                return;
            }
            
            updateRealTimeDisplay();
            updateProgress();
            animationId = requestAnimationFrame(animate);
        }
        
        animate();
    }
    
    function updateRealTimeDisplay() {
        const freqData = AudioPlayer.getFrequencyData();
        
        // Siempre intentar mostrar algo
        if (!freqData || freqData.length === 0) {
            // Si no hay datos de frecuencia, usar datos de tiempo
            const timeData = AudioPlayer.getTimeData();
            if (timeData && timeData.length > 0) {
                drawFromTimeData(timeData);
            }
            return;
        }
        
        const numSegments = 5;
        const binsPerSegment = Math.max(1, Math.floor(freqData.length / numSegments));
        
        const liveColors = [];
        const liveAnalysis = [];
        
        for (let i = 0; i < numSegments; i++) {
            const startBin = i * binsPerSegment;
            const endBin = Math.min(startBin + binsPerSegment, freqData.length);
            
            let maxValue = 0;
            let maxIndex = startBin;
            
            for (let j = startBin; j < endBin; j++) {
                if (freqData[j] > maxValue) {
                    maxValue = freqData[j];
                    maxIndex = j;
                }
            }
            
            const frequency = maxIndex * (AudioPlayer.getSampleRate() / 2) / freqData.length;
            const registro = AudioAnalyzer.classifyRegister(frequency);
            
            liveAnalysis.push({
                segmentIndex: i,
                dominantFrequency: Math.round(frequency),
                registro: registro
            });
            
            liveColors.push(ColorMapper.getColor(registro, frequency));
        }
        
        // Dibujar en canvas de vivo
        Visualizer.drawLive(liveColors, liveAnalysis);
        
        // Actualizar estadísticas en vivo
        const stats = AudioAnalyzer.getStats(liveAnalysis);
        if (liveStats) {
            liveStats.textContent = `Graves: ${stats.porcentajeGraves}% | Medios: ${stats.porcentajeMedios}% | Agudos: ${stats.porcentajeAgudos}%`;
            liveStats.style.color = '#00ff88';
        }
    }
    
    /**
     * Fallback: dibujar desde datos de tiempo si no hay frecuencia
     */
    function drawFromTimeData(timeData) {
        const numSegments = 200;
        const samplesPerSegment = Math.floor(timeData.length / numSegments);
        
        const liveColors = [];
        const liveAnalysis = [];
        
        for (let i = 0; i < numSegments; i++) {
            const start = i * samplesPerSegment;
            const end = Math.min(start + samplesPerSegment, timeData.length);
            
            let sum = 0;
            let count = 0;
            for (let j = start; j < end; j++) {
                sum += Math.abs(timeData[j] - 128);
                count++;
            }
            
            const intensity = count > 0 ? sum / count / 128 : 0;
            const registro = intensity < 0.3 ? 'agudo' : intensity < 0.6 ? 'medio' : 'grave';
            
            liveAnalysis.push({
                segmentIndex: i,
                dominantFrequency: 0,
                registro: registro
            });
            
            liveColors.push(ColorMapper.getColor(registro, 0));
        }
        
        Visualizer.drawLive(liveColors, liveAnalysis);
        
        const stats = AudioAnalyzer.getStats(liveAnalysis);
        if (liveStats) {
            liveStats.textContent = `Graves: ${stats.porcentajeGraves}% | Medios: ${stats.porcentajeMedios}% | Agudos: ${stats.porcentajeAgudos}%`;
            liveStats.style.color = '#00ff88';
        }
    }
    
    function updateProgress() {
        const currentTime = AudioPlayer.getCurrentTime();
        const duration = AudioPlayer.getDuration();
        
        timeCurrent.textContent = formatTime(currentTime);
        
        if (duration > 0) {
            progressBar.value = Math.min(100, (currentTime / duration) * 100);
        }
    }
    
    function stopAnimation() {
        if (animationId) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }
        Visualizer.showLiveMode(false);
        if (liveStats) liveStats.textContent = '';
    }
    
    // ============ EVENTOS ============
    
    // Selección de archivo
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        
        if (file) {
            selectedFile = file;
            fileNameSpan.textContent = file.name;
            fileNameSpan.style.color = '#fff';
            statusMessage.textContent = 'Cargando audio...';
            statusMessage.style.color = '#ffcc00';
            
            AudioPlayer.loadAudio(file)
                .then(() => {
                    timeTotal.textContent = formatTime(AudioPlayer.getDuration());
                    updateButtonsState(false, false);
                    progressBar.value = 0;
                    timeCurrent.textContent = '00:00';
                    
                    // Análisis completo
                    statusMessage.textContent = 'Analizando 2000 segmentos...';
                    
                    setTimeout(() => {
                        const analysis = performFullAnalysis();
                        Visualizer.drawStatic(analysis.colors, analysis.results);
                        
                        const stats = AudioAnalyzer.getStats(analysis.results);
                        if (staticStats) {
                            staticStats.textContent = `Graves: ${stats.porcentajeGraves}% | Medios: ${stats.porcentajeMedios}% | Agudos: ${stats.porcentajeAgudos}%`;
                            staticStats.style.color = '#aaa';
                        }
                        
                        statusMessage.textContent = 'Listo. Presiona Play ▶';
                        statusMessage.style.color = '#00ff88';
                    }, 50);
                })
                .catch(error => {
                    statusMessage.textContent = 'Error: ' + error.message;
                    statusMessage.style.color = '#ff4444';
                });
        } else {
            selectedFile = null;
            fileNameSpan.textContent = 'Ningún archivo seleccionado';
            fileNameSpan.style.color = '#999';
            AudioPlayer.stop();
            stopAnimation();
            updateButtonsState(false, false);
            timeCurrent.textContent = '00:00';
            timeTotal.textContent = '00:00';
            progressBar.value = 0;
            statusMessage.textContent = '';
            if (staticStats) staticStats.textContent = '';
        }
    });
    
    // Play
    btnPlay.addEventListener('click', () => {
        if (!selectedFile) return;
        
        AudioPlayer.init();
        AudioPlayer.play();
        updateButtonsState(true, false);
        statusMessage.textContent = '▶ Reproduciendo...';
        statusMessage.style.color = '#00ff88';
        startRealTimeAnimation();
    });
    
    // Pause
    btnPause.addEventListener('click', () => {
        AudioPlayer.pause();
        updateButtonsState(false, true);
        stopAnimation();
        statusMessage.textContent = '⏸ Pausado';
        statusMessage.style.color = '#ffaa00';
    });
    
    // Stop
    btnStop.addEventListener('click', () => {
        AudioPlayer.stop();
        updateButtonsState(false, false);
        stopAnimation();
        progressBar.value = 0;
        timeCurrent.textContent = '00:00';
        statusMessage.textContent = '⏹ Detenido';
        statusMessage.style.color = '#ffcc00';
        
        // Restaurar vista completa
        if (fullColors.length > 0) {
            Visualizer.drawStatic(fullColors, fullAnalysisResults);
        }
    });
    
    // Barra de progreso
    progressBar.addEventListener('input', () => {
        const duration = AudioPlayer.getDuration();
        if (duration > 0) {
            const seekTime = (progressBar.value / 100) * duration;
            AudioPlayer.seekTo(seekTime);
            timeCurrent.textContent = formatTime(seekTime);
        }
    });
    
    // Estado inicial
    updateButtonsState(false, false);
    
    console.log('🎵 Visualizador listo - 2000 barras análisis | 200 barras en vivo');
    console.log('🔴 Grave = Rojo | 🟢 Medio = Verde | 🔵 Agudo = Azul');
});