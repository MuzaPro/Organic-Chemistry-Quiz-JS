/**
 * Audio Manager
 * Handles sound effects for the quiz
 */
const AudioManager = (() => {
    // Track mute state
    let muted = localStorage.getItem('quizSoundMuted') === 'true';
    
    // Define sound effects
    const sounds = {
        correct: new Audio('assets/sound/correct_answer.mp3'),
        wrong: new Audio('assets/sound/wrong_answer.mp3')
    };
    
    // Preload all sounds
    const preloadSounds = () => {
        for (const sound in sounds) {
            sounds[sound].load();
            sounds[sound].volume = 0.5; // Set volume to 50%
        }
    };
    
    // Short mechanical sounds, made on the fly so they never lag behind the hand
    let audio = null;
    
    const tone = ({ type = 'sine', from, to = from, length, volume, delay = 0 }) => {
        const start = audio.currentTime + delay;
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(from, start);
        oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
        gain.gain.setValueAtTime(volume, start);
        gain.gain.exponentialRampToValueAtTime(.0001, start + length);
        oscillator.connect(gain).connect(audio.destination);
        oscillator.start(start);
        oscillator.stop(start + length);
    };
    
    const click = (volume, pitch) => {
        const length = Math.floor(audio.sampleRate * .03);
        const buffer = audio.createBuffer(1, length, audio.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 6;
        const source = audio.createBufferSource();
        const filter = audio.createBiquadFilter();
        const gain = audio.createGain();
        source.buffer = buffer;
        filter.type = 'bandpass';
        filter.frequency.value = pitch;
        gain.gain.value = volume;
        source.connect(filter).connect(gain).connect(audio.destination);
        source.start();
    };
    
    // step raises the pitch, so repeated sounds climb
    const synths = {
        tick: (step) => click(.35, 2200 + step * 260),
        lift: () => { click(.3, 1500); tone({ from: 260, to: 420, length: .07, volume: .06 }); },
        snap: (step) => {
            click(1.1, 2600);
            tone({ from: 190 + step * 28, to: 85, length: .11, volume: .4 });
            tone({ type: 'triangle', from: 740 * 1.122 ** step, length: .09, volume: .07, delay: .015 });
        },
        charge: () => tone({ type: 'sawtooth', from: 70, to: 520, length: .7, volume: .035 }),
        boom: () => tone({ from: 150, to: 38, length: .5, volume: .5 })
    };
    
    const playSynth = (name, step) => {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        audio = audio || new Context();
        if (audio.state === 'suspended') audio.resume();
        synths[name](step);
    };
    
    // Play a specific sound
    const play = (soundName, step = 0) => {
        if (muted) return;
        if (synths[soundName]) {
            playSynth(soundName, step);
            return;
        }
        if (!sounds[soundName]) return;
        
        // Stop the sound if it's already playing
        sounds[soundName].pause();
        sounds[soundName].currentTime = 0;
        
        // Play the sound with proper error handling
        const playPromise = sounds[soundName].play();
        
        // Handle play promise (required for mobile browsers)
        if (playPromise !== undefined) {
            playPromise.catch(error => {
                // Auto-play might be prevented (especially on mobile)
                console.warn(`Sound playback was prevented: ${error}`);
                
                // Don't show autoplay errors to users
                if (error.name !== 'NotAllowedError') {
                    console.error(`Error playing sound ${soundName}:`, error);
                }
            });
        }
    };
    
    // Toggle mute state
    const toggleMute = () => {
        muted = !muted;
        localStorage.setItem('quizSoundMuted', muted);
        updateMuteButton();
        return muted;
    };
    
    // Update mute button appearance
    const updateMuteButton = () => {
        const muteButton = document.getElementById('mute-btn');
        if (!muteButton) return;
        
        if (muted) {
            muteButton.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" 
                    stroke-linecap="round" stroke-linejoin="round" width="16" height="16">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                    <path d="M16 9.500l5 5M21 9.500l-5 5"></path>
                </svg>`;
            muteButton.setAttribute('title', 'Unmute sounds');
        } else {
            muteButton.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" 
                    stroke-linecap="round" stroke-linejoin="round" width="16" height="16">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
                </svg>`;
            muteButton.setAttribute('title', 'Mute sounds');
        }
    };
    
    // Initialize
    const initialize = () => {
        preloadSounds();
        
        // Add mute button handler
        const muteButton = document.getElementById('mute-btn');
        if (muteButton) {
            muteButton.addEventListener('click', toggleMute);
            updateMuteButton();
        }
    };
    
    // Public API
    return {
        initialize,
        play,
        toggleMute
    };
})();