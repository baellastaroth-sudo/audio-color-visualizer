// audioPlayer.js - Carga y reproduce archivos WAV, MP3 y MP4

const AudioPlayer = {
    audioContext: null,
    audioBuffer: null,
    sourceNode: null,
    analyserNode: null,
    isLoaded: false,
    isPlaying: false,
    isPaused: false,
    pausedAt: 0,
    playbackStartTime: 0,
    audioElement: null, // Para MP3/MP4

    /**
     * Inicializa el AudioContext
     */
    init() {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        // Reanudar si está suspendido
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    },

    /**
     * Detecta el tipo de archivo
     */
    getFileType(file) {
        const name = file.name.toLowerCase();
        if (name.endsWith('.wav')) return 'wav';
        if (name.endsWith('.mp3')) return 'mp3';
        if (name.endsWith('.mp4') || name.endsWith('.m4a')) return 'mp4';
        
        // Detectar por tipo MIME
        if (file.type === 'audio/wav' || file.type === 'audio/wave') return 'wav';
        if (file.type === 'audio/mpeg' || file.type === 'audio/mp3') return 'mp3';
        if (file.type === 'audio/mp4' || file.type === 'video/mp4') return 'mp4';
        
        return 'unknown';
    },

    /**
     * Carga un archivo de audio (WAV, MP3, MP4)
     */
    async loadAudio(file) {
        this.init();
        this.stop();
        
        const fileType = this.getFileType(file);
        console.log('Tipo de archivo detectado:', fileType);
        
        if (fileType === 'wav') {
            return this.loadWAV(file);
        } else if (fileType === 'mp3' || fileType === 'mp4') {
            return this.loadCompressed(file);
        } else {
            throw new Error('Formato no soportado. Usa WAV, MP3 o MP4.');
        }
    },

    /**
     * Carga archivos WAV (decodificación completa)
     */
    async loadWAV(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = async (e) => {
                try {
                    const arrayBuffer = e.target.result;
                    this.audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
                    this.isLoaded = true;
                    console.log('WAV cargado. Duración:', this.audioBuffer.duration, 's');
                    resolve(this.audioBuffer);
                } catch (error) {
                    reject(new Error('Error al decodificar WAV: ' + error.message));
                }
            };
            
            reader.onerror = () => reject(new Error('Error al leer el archivo'));
            reader.readAsArrayBuffer(file);
        });
    },

    /**
     * Carga archivos MP3/MP4 usando AudioElement + MediaElementSource
     */
    async loadCompressed(file) {
        return new Promise((resolve, reject) => {
            // Limpiar elemento anterior
            if (this.audioElement) {
                this.audioElement.pause();
                this.audioElement.src = '';
                this.audioElement = null;
            }
            
            const url = URL.createObjectURL(file);
            
            this.audioElement = new Audio();
            this.audioElement.src = url;
            
            this.audioElement.addEventListener('loadedmetadata', () => {
                console.log('MP3/MP4 cargado. Duración:', this.audioElement.duration, 's');
                
                // Crear buffer falso para compatibilidad
                const length = Math.ceil(this.audioElement.duration * 44100);
                this.audioBuffer = {
                    duration: this.audioElement.duration,
                    sampleRate: 44100,
                    numberOfChannels: 2,
                    length: length,
                    getChannelData: (channel) => {
                        return new Float32Array(length);
                    }
                };
                
                this.isLoaded = true;
                resolve(this.audioBuffer);
            });
            
            this.audioElement.addEventListener('error', () => {
                reject(new Error('Error al cargar el archivo comprimido'));
            });
            
            this.audioElement.load();
        });
    },

    /**
     * Reproduce el audio
     */
    play() {
        this.init();
        
        if (this.isPaused) {
            this.resume();
            return;
        }
        
        if (this.audioElement) {
            // Reproducir MP3/MP4
            this.playCompressed();
        } else if (this.audioBuffer) {
            // Reproducir WAV
            this.playWAV();
        }
    },

    /**
     * Reproduce WAV usando AudioBufferSourceNode
     */
    playWAV() {
        if (!this.audioBuffer || !this.audioContext) return;
        
        this.sourceNode = this.audioContext.createBufferSource();
        this.sourceNode.buffer = this.audioBuffer;
        
        this.analyserNode = this.audioContext.createAnalyser();
        this.analyserNode.fftSize = 2048;
        this.analyserNode.smoothingTimeConstant = 0.8;
        
        this.sourceNode.connect(this.analyserNode);
        this.analyserNode.connect(this.audioContext.destination);
        
        this.sourceNode.start(0, this.pausedAt);
        this.playbackStartTime = this.audioContext.currentTime - this.pausedAt;
        this.isPlaying = true;
        this.isPaused = false;
        
        this.sourceNode.onended = () => {
            if (!this.isPaused) {
                this.isPlaying = false;
                this.pausedAt = 0;
            }
        };
    },

    /**
     * Reproduce MP3/MP4 usando AudioElement + MediaElementSource
     */
    playCompressed() {
        if (!this.audioElement || !this.audioContext) return;
        
        // Crear MediaElementSource (solo una vez)
        if (!this.mediaSource) {
            this.mediaSource = this.audioContext.createMediaElementSource(this.audioElement);
        }
        
        this.analyserNode = this.audioContext.createAnalyser();
        this.analyserNode.fftSize = 2048;
        this.analyserNode.smoothingTimeConstant = 0.8;
        
        this.mediaSource.connect(this.analyserNode);
        this.analyserNode.connect(this.audioContext.destination);
        
        this.audioElement.currentTime = this.pausedAt;
        this.audioElement.play();
        this.isPlaying = true;
        this.isPaused = false;
        
        this.audioElement.onended = () => {
            if (!this.isPaused) {
                this.isPlaying = false;
                this.pausedAt = 0;
            }
        };
    },

    /**
     * Pausa la reproducción
     */
    pause() {
        if (!this.isPlaying) return;
        
        this.pausedAt = this.getCurrentTime();
        
        if (this.audioElement) {
            this.audioElement.pause();
        } else if (this.sourceNode) {
            try { this.sourceNode.stop(); } catch (e) {}
            this.sourceNode.disconnect();
        }
        
        this.isPlaying = false;
        this.isPaused = true;
    },

    /**
     * Reanuda
     */
    resume() {
        if (!this.isPaused) return;
        
        if (this.audioElement) {
            this.playCompressed();
        } else if (this.audioBuffer) {
            this.playWAV();
        }
    },

    /**
     * Detiene
     */
    stop() {
        if (this.audioElement) {
            this.audioElement.pause();
            this.audioElement.currentTime = 0;
        }
        if (this.sourceNode) {
            try { this.sourceNode.stop(); } catch (e) {}
            this.sourceNode.disconnect();
        }
        this.isPlaying = false;
        this.isPaused = false;
        this.pausedAt = 0;
    },

    /**
     * Tiempo actual
     */
    getCurrentTime() {
        if (this.audioElement && (this.isPlaying || this.isPaused)) {
            return this.audioElement.currentTime;
        }
        if (this.isPlaying && this.audioContext) {
            return this.audioContext.currentTime - this.playbackStartTime;
        }
        return this.pausedAt;
    },

    /**
     * Buscar posición
     */
    seekTo(seconds) {
        const wasPlaying = this.isPlaying;
        
        if (wasPlaying) {
            if (this.audioElement) {
                this.audioElement.pause();
            } else if (this.sourceNode) {
                try { this.sourceNode.stop(); } catch (e) {}
                this.sourceNode.disconnect();
            }
        }
        
        this.pausedAt = Math.max(0, Math.min(seconds, this.getDuration()));
        
        if (this.audioElement) {
            this.audioElement.currentTime = this.pausedAt;
        }
        
        if (wasPlaying) {
            this.resume();
        }
    },

    /**
     * Datos de frecuencia en tiempo real
     */
    getFrequencyData() {
        if (!this.analyserNode) return new Uint8Array(0);
        const dataArray = new Uint8Array(this.analyserNode.frequencyBinCount);
        this.analyserNode.getByteFrequencyData(dataArray);
        return dataArray;
    },

    /**
     * Datos de tiempo en tiempo real
     */
    getTimeData() {
        if (!this.analyserNode) return new Uint8Array(0);
        const dataArray = new Uint8Array(this.analyserNode.fftSize);
        this.analyserNode.getByteTimeDomainData(dataArray);
        return dataArray;
    },

    /**
     * Datos completos (solo para WAV)
     */
    getAudioData() {
        if (!this.audioBuffer) return null;
        
        if (this.audioBuffer.numberOfChannels === 1) {
            return this.audioBuffer.getChannelData(0);
        } else {
            const left = this.audioBuffer.getChannelData(0);
            const right = this.audioBuffer.getChannelData(1);
            const mono = new Float32Array(left.length);
            for (let i = 0; i < left.length; i++) {
                mono[i] = (left[i] + right[i]) / 2;
            }
            return mono;
        }
    },

    /**
     * Duración
     */
    getDuration() {
        if (this.audioElement) return this.audioElement.duration || 0;
        if (this.audioBuffer) return this.audioBuffer.duration || 0;
        return 0;
    },

    /**
     * Sample rate
     */
    getSampleRate() {
        if (this.audioBuffer) return this.audioBuffer.sampleRate || 44100;
        return 44100;
    }
};