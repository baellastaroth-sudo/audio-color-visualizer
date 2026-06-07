// audioAnalyzer.js - Analiza frecuencias del sonido

const AudioAnalyzer = {
    
    /**
     * Analiza el audio y devuelve la frecuencia predominante de cada segmento
     * @param {Float32Array} audioData - Datos de audio en mono
     * @param {number} sampleRate - Frecuencia de muestreo
     * @param {number} duration - Duración en segundos
     * @returns {Array} - Array de objetos con frecuencia y registro
     */
    analyze(audioData, sampleRate, duration) {
        
        const numSegments = 60;
        const samplesPerSegment = Math.floor(audioData.length / numSegments);
        
        const results = [];
        
        for (let i = 0; i < numSegments; i++) {
            const start = i * samplesPerSegment;
            const end = Math.min(start + samplesPerSegment, audioData.length);
            
            // Extraer segmento
            const segment = audioData.slice(start, end);
            
            // Calcular frecuencia predominante
            const dominantFreq = this.findDominantFrequency(segment, sampleRate);
            
            // Clasificar por registro musical
            const registro = this.classifyRegister(dominantFreq);
            
            results.push({
                segmentIndex: i,
                dominantFrequency: dominantFreq,
                registro: registro,
                timeStart: (start / audioData.length) * duration,
                timeEnd: (end / audioData.length) * duration
            });
        }
        
        return results;
    },
    
    /**
     * Encuentra la frecuencia predominante usando autocorrelación
     * @param {Float32Array} segment - Segmento de audio
     * @param {number} sampleRate - Frecuencia de muestreo
     * @returns {number} - Frecuencia en Hz
     */
    findDominantFrequency(segment, sampleRate) {
        
        // Aplicar ventana de Hann para reducir fugas espectrales
        const windowed = new Float32Array(segment.length);
        for (let i = 0; i < segment.length; i++) {
            const hann = 0.5 * (1 - Math.cos(2 * Math.PI * i / (segment.length - 1)));
            windowed[i] = segment[i] * hann;
        }
        
        // Autocorrelación simple
        const minLag = Math.floor(sampleRate / 5000); // Frecuencia máxima: 5000 Hz
        const maxLag = Math.floor(sampleRate / 20);    // Frecuencia mínima: 20 Hz
        const correlationSize = Math.min(maxLag, windowed.length / 2);
        
        let bestCorrelation = -Infinity;
        let bestLag = minLag;
        
        for (let lag = minLag; lag < correlationSize; lag++) {
            let correlation = 0;
            for (let i = 0; i < correlationSize - lag; i++) {
                correlation += windowed[i] * windowed[i + lag];
            }
            
            if (correlation > bestCorrelation) {
                bestCorrelation = correlation;
                bestLag = lag;
            }
        }
        
        // Convertir lag a frecuencia
        const frequency = sampleRate / bestLag;
        
        return Math.round(frequency);
    },
    
    /**
     * Clasifica la frecuencia en un registro musical
     * 
     * Referencias de notas musicales (en Hz):
     * Do3 (C4) = 261.63 Hz
     * La3 (A4) = 440 Hz
     * Do4 (C5) = 523.25 Hz
     * Do5 (C6) = 1046.50 Hz
     * 
     * @param {number} freq - Frecuencia en Hz
     * @returns {string} - 'grave', 'medio', 'agudo'
     */
    classifyRegister(freq) {
        // Do3 = ~262 Hz, Do5 = ~1047 Hz
        
        if (freq < 262) {
            // Por debajo de Do3
            return 'grave';
        } else if (freq >= 262 && freq <= 1047) {
            // Entre Do3 y Do5 (incluye La3=440, Do4=523)
            return 'medio';
        } else {
            // Por encima de Do5
            return 'agudo';
        }
    },
    
    /**
     * Obtiene estadísticas del análisis
     * @param {Array} results - Resultados del análisis
     * @returns {Object}
     */
    getStats(results) {
        let graves = 0, medios = 0, agudos = 0;
        
        results.forEach(r => {
            if (r.registro === 'grave') graves++;
            else if (r.registro === 'medio') medios++;
            else agudos++;
        });
        
        return {
            total: results.length,
            graves: graves,
            medios: medios,
            agudos: agudos,
            porcentajeGraves: ((graves / results.length) * 100).toFixed(1),
            porcentajeMedios: ((medios / results.length) * 100).toFixed(1),
            porcentajeAgudos: ((agudos / results.length) * 100).toFixed(1)
        };
    }
};