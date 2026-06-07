// visualizer.js - Muestra los colores en el canvas

const Visualizer = {
    
    canvasStatic: null,
    ctxStatic: null,
    canvasLive: null,
    ctxLive: null,
    
    init() {
        this.canvasStatic = document.getElementById('colorCanvas');
        if (this.canvasStatic) {
            this.ctxStatic = this.canvasStatic.getContext('2d');
        }
        
        this.canvasLive = document.getElementById('colorCanvasLive');
        if (this.canvasLive) {
            this.ctxLive = this.canvasLive.getContext('2d');
        }
        
        this.resize();
        window.addEventListener('resize', () => this.resize());
    },
    
    resize() {
        if (this.canvasStatic) {
            this.canvasStatic.width = this.canvasStatic.offsetWidth || 900;
            this.canvasStatic.height = this.canvasStatic.offsetHeight || 350;
        }
        if (this.canvasLive) {
            this.canvasLive.width = this.canvasLive.offsetWidth || 900;
            this.canvasLive.height = this.canvasLive.offsetHeight || 200;
        }
    },
    
    /**
     * Dibuja 2000 barras (análisis completo)
     */
    drawStatic(colors, analysisResults) {
        if (!this.ctxStatic || !this.canvasStatic) {
            this.init();
        }
        
        const ctx = this.ctxStatic;
        const width = this.canvasStatic.width;
        const height = this.canvasStatic.height;
        
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = '#121226';
        ctx.fillRect(0, 0, width, height);
        
        if (!colors || colors.length === 0) {
            ctx.fillStyle = '#888';
            ctx.font = '16px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('Sin datos', width / 2, height / 2);
            return;
        }
        
        const barWidth = Math.max(1, width / colors.length);
        const marginBottom = 25;
        const maxBarHeight = height - marginBottom - 10;
        
        for (let i = 0; i < colors.length; i++) {
            const x = i * barWidth;
            const registro = analysisResults[i].registro;
            
            let barHeight;
            switch (registro) {
                case 'grave': barHeight = maxBarHeight * 1.0; break;
                case 'medio': barHeight = maxBarHeight * 0.6; break;
                case 'agudo': barHeight = maxBarHeight * 0.8; break;
                default: barHeight = maxBarHeight * 0.3;
            }
            
            const y = height - barHeight - marginBottom;
            ctx.fillStyle = ColorMapper.toCSSColor(colors[i]);
            ctx.fillRect(x, y, barWidth, barHeight);
        }
        
        this.drawThresholds(ctx, width, height, maxBarHeight, marginBottom);
    },
    
    /**
     * Dibuja 200 barras (en vivo)
     */
    drawLive(colors, analysisResults) {
        if (!this.ctxLive || !this.canvasLive) {
            this.init();
        }
        
        if (!this.ctxLive || !this.canvasLive) return;
        
        const ctx = this.ctxLive;
        const width = this.canvasLive.width;
        const height = this.canvasLive.height;
        
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = '#0a0a1a';
        ctx.fillRect(0, 0, width, height);
        
        if (!colors || colors.length === 0) return;
        
        const barWidth = Math.max(3, width / colors.length);
        const marginBottom = 25;
        const maxBarHeight = height - marginBottom - 10;
        
        for (let i = 0; i < colors.length; i++) {
            const x = i * barWidth;
            const registro = analysisResults[i].registro;
            
            let barHeight;
            switch (registro) {
                case 'grave': barHeight = maxBarHeight * 1.0; break;
                case 'medio': barHeight = maxBarHeight * 0.6; break;
                case 'agudo': barHeight = maxBarHeight * 0.8; break;
                default: barHeight = maxBarHeight * 0.3;
            }
            
            const y = height - barHeight - marginBottom;
            ctx.fillStyle = ColorMapper.toCSSColor(colors[i]);
            ctx.fillRect(x, y, barWidth - 1, barHeight);
        }
        
        this.drawThresholds(ctx, width, height, maxBarHeight, marginBottom);
        
        // Borde "en vivo"
        ctx.strokeStyle = '#00ff88';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, width - 2, height - 2);
    },
    
    drawThresholds(ctx, width, height, maxBarHeight, marginBottom) {
        const yGrave = height - (maxBarHeight * 0.9) - marginBottom;
        const yMedio = height - (maxBarHeight * 0.5) - marginBottom;
        
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        
        ctx.strokeStyle = 'rgba(255, 80, 80, 0.4)';
        ctx.beginPath();
        ctx.moveTo(0, yGrave);
        ctx.lineTo(width, yGrave);
        ctx.stroke();
        
        ctx.strokeStyle = 'rgba(80, 255, 130, 0.4)';
        ctx.beginPath();
        ctx.moveTo(0, yMedio);
        ctx.lineTo(width, yMedio);
        ctx.stroke();
        
        ctx.setLineDash([]);
        ctx.font = '9px Arial';
        ctx.fillStyle = 'rgba(255, 80, 80, 0.7)';
        ctx.fillText('GRAVE', 3, yGrave - 2);
        ctx.fillStyle = 'rgba(80, 255, 130, 0.7)';
        ctx.fillText('MEDIO', 3, yMedio - 2);
        ctx.fillStyle = 'rgba(80, 130, 255, 0.7)';
        ctx.fillText('AGUDO', 3, 14);
    },
    
    showLiveMode(show) {
        const staticSection = document.getElementById('staticSection');
        const liveSection = document.getElementById('liveSection');
        
        if (!staticSection || !liveSection) return;
        
        if (show) {
            staticSection.style.opacity = '0.5';
            liveSection.style.display = 'block';
            
            // Redimensionar canvas de vivo
            setTimeout(() => {
                if (this.canvasLive) {
                    this.canvasLive.width = this.canvasLive.offsetWidth || 900;
                    this.canvasLive.height = this.canvasLive.offsetHeight || 200;
                }
            }, 50);
        } else {
            staticSection.style.opacity = '1';
            liveSection.style.display = 'none';
        }
    }
};