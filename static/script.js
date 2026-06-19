let isListening = false;
let isProcessing = false;
let wakeWordRecognition = null;
let commandRecognition = null;
let synth = window.speechSynthesis;
let audioAnimating = false;

// ============================================
// BACKGROUND ESPACIAL
// ============================================
const spaceCanvas = document.getElementById('spaceCanvas');
const ctx = spaceCanvas.getContext('2d');
let stars = [];
let shootingStars = [];

function resizeSpaceCanvas() {
    spaceCanvas.width = window.innerWidth;
    spaceCanvas.height = window.innerHeight;
    initStars();
}

function initStars() {
    stars = [];
    const starCount = Math.min(200, Math.floor((spaceCanvas.width * spaceCanvas.height) / 5000));
    
    for (let i = 0; i < starCount; i++) {
        stars.push({
            x: Math.random() * spaceCanvas.width,
            y: Math.random() * spaceCanvas.height,
            size: Math.random() * 1.5 + 0.3,
            opacity: Math.random() * 0.8 + 0.2,
            twinkleSpeed: Math.random() * 0.02 + 0.01,
            twinklePhase: Math.random() * Math.PI * 2
        });
    }
}

function createShootingStar() {
    if (Math.random() < 0.005) {
        shootingStars.push({
            x: Math.random() * spaceCanvas.width,
            y: 0,
            length: Math.random() * 80 + 40,
            speed: Math.random() * 8 + 6,
            angle: Math.PI / 4 + (Math.random() - 0.5) * 0.3,
            opacity: 1,
            life: 0
        });
    }
}
function animateSpace() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, spaceCanvas.width, spaceCanvas.height);
    
    stars.forEach(star => {
        star.twinklePhase += star.twinkleSpeed;
        const currentOpacity = star.opacity * (0.5 + Math.sin(star.twinklePhase) * 0.5);
        
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${currentOpacity})`;
        ctx.fill();
        
        if (star.size > 1) {
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.size * 2, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${currentOpacity * 0.1})`;
            ctx.fill();
        }
    });
    
    createShootingStar();
    
    shootingStars = shootingStars.filter(ss => {
        ss.x += Math.cos(ss.angle) * ss.speed;
        ss.y += Math.sin(ss.angle) * ss.speed;
        ss.life++;
        ss.opacity = Math.max(0, 1 - ss.life / 60);
        
        if (ss.opacity <= 0) return false;
        
        const gradient = ctx.createLinearGradient(
            ss.x, ss.y,
            ss.x - Math.cos(ss.angle) * ss.length,
            ss.y - Math.sin(ss.angle) * ss.length
        );
        gradient.addColorStop(0, `rgba(255, 255, 255, ${ss.opacity})`);
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        
        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(
            ss.x - Math.cos(ss.angle) * ss.length,
            ss.y - Math.sin(ss.angle) * ss.length
        );
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 2;
        ctx.stroke();
                return true;
    });
    
    requestAnimationFrame(animateSpace);
}

resizeSpaceCanvas();
window.addEventListener('resize', resizeSpaceCanvas);
animateSpace();

// ============================================
// AUDIO VISUALIZER CIRCULAR
// ============================================
const audioCanvas = document.getElementById('audioVisualizer');
const audioCtx = audioCanvas.getContext('2d');
let audioBars = [];

function resizeAudioCanvas() {
    const dpr = window.devicePixelRatio || 1;
    audioCanvas.width = audioCanvas.offsetWidth * dpr;
    audioCanvas.height = audioCanvas.offsetHeight * dpr;
    audioCtx.scale(dpr, dpr);
}

resizeAudioCanvas();

const barCount = 64;
for (let i = 0; i < barCount; i++) {
    audioBars.push({
        height: 0,
        targetHeight: 0,
        angle: (i / barCount) * Math.PI * 2
    });
}

function animateAudio() {
    const width = audioCanvas.offsetWidth;
    const height = audioCanvas.offsetHeight;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = 90;
    
    audioCtx.clearRect(0, 0, width, height);
    
    audioBars.forEach((bar, i) => {
        bar.height += (bar.targetHeight - bar.height) * 0.15;
        
        if (audioAnimating) {
            if (Math.random() < 0.4) {
                bar.targetHeight = Math.random() * 40 + 10;            }
        } else {
            bar.targetHeight = 3;
        }
        
        const angle = bar.angle;
        const x1 = centerX + Math.cos(angle) * radius;
        const y1 = centerY + Math.sin(angle) * radius;
        const x2 = centerX + Math.cos(angle) * (radius + bar.height);
        const y2 = centerY + Math.sin(angle) * (radius + bar.height);
        
        const gradient = audioCtx.createLinearGradient(x1, y1, x2, y2);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0.1)');
        
        audioCtx.beginPath();
        audioCtx.moveTo(x1, y1);
        audioCtx.lineTo(x2, y2);
        audioCtx.strokeStyle = gradient;
        audioCtx.lineWidth = 2;
        audioCtx.lineCap = 'round';
        audioCtx.stroke();
        
        audioCtx.shadowColor = '#fff';
        audioCtx.shadowBlur = 5;
        audioCtx.stroke();
        audioCtx.shadowBlur = 0;
    });
    
    requestAnimationFrame(animateAudio);
}

animateAudio();

// ============================================
// WAKE WORD DETECTION - SEMPRE OUVINDO "JARVIS"
// ============================================
function startWakeWordDetection() {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        showTranscript('Reconhecimento de voz não suportado.');
        return;
    }
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    wakeWordRecognition = new SpeechRecognition();
    wakeWordRecognition.lang = 'pt-BR';
    wakeWordRecognition.continuous = true;
    wakeWordRecognition.interimResults = false;
    
    wakeWordRecognition.onstart = () => {        isListening = true;
        document.getElementById('statusLabel').textContent = 'AGUARDANDO "JARVIS"';
    };
    
    wakeWordRecognition.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript.toLowerCase().trim();
            
            if (transcript.includes('jarvis') || transcript.includes('jarvis.') || transcript.includes('jarvis,')) {
                console.log('Wake word detectada:', transcript);
                wakeWordRecognition.stop();
                activateJarvis();
                break;
            }
        }
    };
    
    wakeWordRecognition.onerror = (event) => {
        console.error('Erro wake word:', event.error);
        if (event.error !== 'aborted') {
            setTimeout(() => {
                if (!isProcessing) {
                    wakeWordRecognition.start();
                }
            }, 1000);
        }
    };
    
    wakeWordRecognition.onend = () => {
        isListening = false;
        if (!isProcessing) {
            setTimeout(() => {
                wakeWordRecognition.start();
            }, 500);
        }
    };
    
    wakeWordRecognition.start();
}

// ============================================
// ATIVAR JARVIS APÓS WAKE WORD
// ============================================
function activateJarvis() {
    const statusLabel = document.getElementById('statusLabel');
    
    // Feedback sonoro
    speak('Sim, senhor?');
    statusLabel.textContent = 'OUVINDO...';
    showTranscript('');    
    // Aguarda um pouco e começa a ouvir o comando
    setTimeout(() => {
        listenForCommand();
    }, 1000);
}

// ============================================
// OUVIR COMANDO
// ============================================
function listenForCommand() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    commandRecognition = new SpeechRecognition();
    commandRecognition.lang = 'pt-BR';
    commandRecognition.continuous = false;
    commandRecognition.interimResults = true;
    
    commandRecognition.onstart = () => {
        audioAnimating = true;
        document.getElementById('statusLabel').textContent = 'OUVINDO...';
    };
    
    commandRecognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                finalTranscript += transcript;
            } else {
                interimTranscript += transcript;
            }
        }
        
        if (interimTranscript) showTranscript(interimTranscript, true);
        
        if (finalTranscript) {
            showTranscript(finalTranscript);
            processVoiceCommand(finalTranscript);
        }
    };
    
    commandRecognition.onerror = (event) => {
        console.error('Erro comando:', event.error);
        audioAnimating = false;
        document.getElementById('statusLabel').textContent = 'AGUARDANDO "JARVIS"';
        
        if (event.error === 'no-speech') {
            showTranscript('Não ouvi nada.');        }
        
        setTimeout(() => {
            wakeWordRecognition.start();
        }, 1000);
    };
    
    commandRecognition.onend = () => {
        audioAnimating = false;
        if (!isProcessing) {
            document.getElementById('statusLabel').textContent = 'AGUARDANDO "JARVIS"';
            setTimeout(() => {
                wakeWordRecognition.start();
            }, 500);
        }
    };
    
    commandRecognition.start();
}

// ============================================
// PROCESSAR COMANDO
// ============================================
async function processVoiceCommand(message) {
    const statusLabel = document.getElementById('statusLabel');
    
    isProcessing = true;
    statusLabel.textContent = 'PROCESSANDO...';
    
    try {
        const response = await fetch('/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message })
        });
        
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullText = '';
        
        statusLabel.textContent = 'RESPONDENDO...';
        audioAnimating = true;
        
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            const chunk = decoder.decode(value);
            const lines = chunk.split('\n');
                        for (const line of lines) {
                if (line.startsWith('data: ')) {
                    try {
                        const data = JSON.parse(line.slice(6));
                        if (data.content) {
                            fullText += data.content;
                            showTranscript(fullText);
                        }
                        if (data.done) fullText = data.full || fullText;
                        if (data.error) showTranscript('Erro: ' + data.error);
                    } catch (e) {}
                }
            }
        }
        
        if (fullText) {
            speak(fullText);
        }
        
    } catch (error) {
        console.error('Erro:', error);
        showTranscript('Erro de conexão.');
        speak('Desculpe, senhor. Ocorreu um erro de conexão.');
    } finally {
        isProcessing = false;
        statusLabel.textContent = 'AGUARDANDO "JARVIS"';
        
        // Volta a ouvir wake word
        setTimeout(() => {
            wakeWordRecognition.start();
        }, 2000);
    }
}

// ============================================
// TEXT-TO-SPEECH
// ============================================
function speak(text) {
    if (!synth) return;
    
    synth.cancel();
    const cleanText = text.replace(/[⚠️🚀✨💡🔥🎯]/g, '').trim();
    if (!cleanText) return;
    
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'pt-BR';
    utterance.rate = 1.0;
    utterance.pitch = 0.9;
    utterance.volume = 1.0;
        const voices = synth.getVoices();
    const ptVoices = voices.filter(v => v.lang.startsWith('pt'));
    const maleVoice = ptVoices.find(v => 
        v.name.toLowerCase().includes('male') || 
        v.name.toLowerCase().includes('daniel') ||
        v.name.toLowerCase().includes('ricardo')
    );
    
    if (maleVoice) utterance.voice = maleVoice;
    else if (ptVoices.length > 0) utterance.voice = ptVoices[0];
    
    utterance.onstart = () => {
        audioAnimating = true;
        document.getElementById('statusLabel').textContent = 'FALANDO...';
    };
    
    utterance.onend = () => {
        audioAnimating = false;
        document.getElementById('statusLabel').textContent = 'AGUARDANDO "JARVIS"';
    };
    
    synth.speak(utterance);
}

if (synth) {
    synth.onvoiceschanged = () => synth.getVoices();
}

// ============================================
// TRANSCRIPT
// ============================================
function showTranscript(text, isInterim = false) {
    const transcript = document.getElementById('transcript');
    transcript.textContent = text;
    transcript.style.opacity = isInterim ? '0.6' : '0.9';
}

// ============================================
// UTILITÁRIOS
// ============================================
async function clearChat() {
    if (!confirm('Limpar histórico?')) return;
    
    try {
        await fetch('/clear', { method: 'POST' });
        showTranscript('Memória limpa.');
        speak('Memória limpa, senhor.');
    } catch (error) {
        console.error('Erro:', error);
    }}

function updateIndicators() {
    const indicators = document.querySelectorAll('.indicator-fill');
    indicators.forEach(ind => {
        const currentWidth = parseInt(ind.style.width);
        const newWidth = Math.max(20, Math.min(100, currentWidth + (Math.random() - 0.5) * 8));
        ind.style.width = newWidth + '%';
    });
}

setInterval(updateIndicators, 3000);

// ============================================
// LOADING
// ============================================
window.addEventListener('load', () => {
    const loadingBar = document.getElementById('loadingBar');
    let progress = 0;
    
    const loadInterval = setInterval(() => {
        progress += Math.random() * 15 + 5;
        if (progress >= 100) {
            progress = 100;
            clearInterval(loadInterval);
            setTimeout(() => {
                document.getElementById('loadingOverlay').classList.add('hidden');
                setTimeout(() => {
                    speak('Sistemas online. Diga "Jarvis" para me ativar.');
                    showTranscript('Diga "Jarvis" para me ativar');
                    startWakeWordDetection();
                }, 500);
            }, 300);
        }
        loadingBar.style.width = progress + '%';
    }, 200);
});

setInterval(() => {
    if (Math.random() < 0.1) {
        document.querySelector('.jarvis-title').classList.add('glitch');
        setTimeout(() => {
            document.querySelector('.jarvis-title').classList.remove('glitch');
        }, 300);
    }
}, 5000);
