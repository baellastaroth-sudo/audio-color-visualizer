// colorMapper.js - Convierte frecuencias/registros en colores

const ColorMapper = {
    
    // Colores base CORREGIDOS
    colors: {
        grave: { r: 255, g: 40, b: 40 },    // ROJO = Grave
        medio: { r: 0, g: 220, b: 80 },      // VERDE = Medio
        agudo: { r: 0, g: 100, b: 255 }      // AZUL = Agudo (suave)
    },
    
    /**
     * Convierte un array de resultados de análisis a colores
     */
    mapToColors(analysisResults) {
        return analysisResults.map(result => {
            return this.getColor(result.registro, result.dominantFrequency);
        });
    },
    
    /**
     * Obtiene el color según el registro y frecuencia
     */
    getColor(registro, frequency) {
        
        switch (registro) {
            case 'grave':
                return this.getGraveColor(frequency);
            case 'medio':
                return this.getMedioColor(frequency);
            case 'agudo':
                return this.getAgudoColor(frequency);
            default:
                return { r: 30, g: 30, b: 30 };
        }
    },
    
    /**
     * Color para graves: ROJO (más intenso = más grave)
     */
    getGraveColor(freq) {
        const factor = Math.min(1, (262 - freq) / (262 - 20));
        return {
            r: Math.floor(180 + 75 * factor),
            g: Math.floor(40 - 30 * factor),
            b: Math.floor(40 - 30 * factor)
        };
    },
    
    /**
     * Color para medios: VERDE
     */
    getMedioColor(freq) {
        const factor = (freq - 262) / (1047 - 262);
        return {
            r: Math.floor(0 + 100 * factor),
            g: Math.floor(180 + 75 * factor),
            b: Math.floor(80 - 50 * factor)
        };
    },
    
    /**
     * Color para agudos: AZUL (más brillante = más agudo)
     */
    getAgudoColor(freq) {
        const factor = Math.min(1, (freq - 1047) / (5000 - 1047));
        return {
            r: Math.floor(0 + 0 * factor),
            g: Math.floor(80 + 80 * factor),
            b: Math.floor(180 + 75 * factor)
        };
    },
    
    /**
     * Convierte color RGB a string CSS
     */
    toCSSColor(color) {
        return `rgb(${color.r}, ${color.g}, ${color.b})`;
    }
};