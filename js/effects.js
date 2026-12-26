/**
 * Effects
 * The moving light, the honeycomb wall behind the quiz, sparks and small helpers.
 * Everything here is decoration: the quiz works without it.
 */
const Effects = (() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;
    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    
    const canvas = document.getElementById('wall');
    const ctx = canvas.getContext('2d');
    const SIZE = 46; // hexagon radius
    let cells = [];
    let sprites = {};
    let waves = [];
    let frame = 0;
    let tiltEnabled = true;
    
    const pointer = { x: -999, y: -999 };
    const light = { x: -.8, y: -.9 };
    const lightTarget = { x: -.8, y: -.9 };
    
    const hexPath = (c, x, y, r) => {
        c.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = Math.PI / 6 + i * Math.PI / 3;
            c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
        }
        c.closePath();
    };
    
    // Draw each kind of cell once with its soft shadows, then stamp it
    const makeSprites = () => {
        const css = getComputedStyle(root);
        const color = (name) => css.getPropertyValue(name).trim();
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const side = SIZE * 3;
        const make = (paint) => {
            const c = document.createElement('canvas');
            c.width = c.height = side * ratio;
            const g = c.getContext('2d');
            g.scale(ratio, ratio);
            paint(g, side / 2);
            return c;
        };
        const cell = (g, m, fill, shade, hi, blur, offset) => {
            [[shade, offset], [hi, -offset]].forEach(([shadow, d]) => {
                g.shadowColor = shadow;
                g.shadowBlur = blur * ratio;
                g.shadowOffsetX = g.shadowOffsetY = d * ratio;
                g.fillStyle = fill;
                hexPath(g, m, m, SIZE - 7);
                g.fill();
            });
        };
        sprites = {
            up: make((g, m) => cell(g, m, color('--face'), color('--shade'), color('--light'), 12, 6)),
            hot: make((g, m) => {
                const fill = g.createLinearGradient(m - SIZE, m - SIZE, m + SIZE, m + SIZE);
                fill.addColorStop(0, color('--hot-hi'));
                fill.addColorStop(1, color('--hot'));
                cell(g, m, fill, color('--hot'), color('--hot-hi'), 16, 0);
            })
        };
    };
    
    const layout = () => {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = innerWidth * ratio;
        canvas.height = innerHeight * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        cells = [];
        const dx = SIZE * Math.sqrt(3);
        const dy = SIZE * 1.5;
        for (let row = 0; row * dy < innerHeight + SIZE * 2; row++) {
            for (let col = 0; col * dx < innerWidth + SIZE * 2; col++) {
                cells.push({ x: col * dx + (row % 2) * dx / 2, y: row * dy, h: 0, rest: .12 + Math.random() * .3 });
            }
        }
        cells.forEach(cell => { cell.h = cell.rest; });
        makeSprites();
        wake();
    };
    
    const draw = (now) => {
        frame = 0;
        let busy = false;
        const css = innerWidth;
        ctx.clearRect(0, 0, css, innerHeight);
        waves = waves.filter(wave => now - wave.start < 1900);
        
        cells.forEach(cell => {
            let target = cell.rest;
            let glow = 0;
            const near = Math.hypot(cell.x - pointer.x, cell.y - pointer.y);
            if (near < 210) target += (1 - near / 210) * .8;
            waves.forEach(wave => {
                const age = (now - wave.start) / 1000;
                if (age < 0) return;
                const gap = (Math.hypot(cell.x - wave.x, cell.y - wave.y) - age * 1050) / 120;
                glow += Math.exp(-gap * gap) * wave.power * Math.max(0, 1 - age / 1.9);
            });
            const step = (Math.min(1, target + glow) - cell.h) * .16;
            cell.h += step;
            if (Math.abs(step) > .002) busy = true;
            
            const s = SIZE * 3 * (1 + glow * .12);
            ctx.globalAlpha = cell.h;
            ctx.drawImage(sprites.up, cell.x - s / 2, cell.y - s / 2, s, s);
            if (glow > .02) {
                ctx.globalAlpha = Math.min(1, glow);
                ctx.drawImage(sprites.hot, cell.x - s / 2, cell.y - s / 2, s, s);
            }
        });
        
        // The light glides after the pointer, always from above
        light.x += (lightTarget.x - light.x) * .1;
        light.y += (lightTarget.y - light.y) * .1;
        if (Math.abs(lightTarget.x - light.x) + Math.abs(lightTarget.y - light.y) > .01) busy = true;
        root.style.setProperty('--lx', light.x.toFixed(3));
        root.style.setProperty('--ly', light.y.toFixed(3));
        const tilt = tiltEnabled ? 1 : 0;
        root.style.setProperty('--ry', `${((light.x + .8) * 1.5 * tilt).toFixed(2)}deg`);
        root.style.setProperty('--rx', `${((light.y + .9) * -3 * tilt).toFixed(2)}deg`);
        
        if (busy || waves.length) wake();
    };
    
    const wake = () => { if (!frame) frame = requestAnimationFrame(draw); };
    
    /** Send a ring of glowing cells across the wall */
    const wave = (x, y, power = 1, delay = 0) => {
        if (calm) return;
        waves.push({ x, y, power, start: performance.now() + delay });
        wake();
    };
    
    /** Throw sparks and a shock ring out of a point */
    const burst = (x, y, count = 26) => {
        if (calm) return;
        const ring = document.createElement('div');
        ring.className = 'ring';
        document.body.append(ring);
        ring.animate([
            { transform: `translate(${x}px, ${y}px) scale(.9)`, opacity: 1 },
            { transform: `translate(${x}px, ${y}px) scale(2.6)`, opacity: 0 }
        ], { duration: 650, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' });
        setTimeout(() => ring.remove(), 700);
        
        for (let i = 0; i < count; i++) {
            const spark = document.createElement('div');
            spark.className = 'spark';
            document.body.append(spark);
            const angle = (i / count) * Math.PI * 2 + Math.random() * .4;
            const reach = 110 + Math.random() * 190;
            const dx = Math.cos(angle) * reach;
            const dy = Math.sin(angle) * reach;
            const size = .4 + Math.random() * .9;
            const life = 700 + Math.random() * 500;
            spark.animate([
                { transform: `translate(${x - 8}px, ${y - 9}px) scale(${size})`, opacity: 1, easing: 'cubic-bezier(.1,.8,.4,1)' },
                { transform: `translate(${x - 8 + dx}px, ${y - 9 + dy}px) scale(${size}) rotate(140deg)`, opacity: 1, offset: .55, easing: 'ease-in' },
                { transform: `translate(${x - 8 + dx * 1.1}px, ${y + 80 + dy}px) scale(0) rotate(260deg)`, opacity: 1 }
            ], { duration: life, fill: 'forwards' });
            setTimeout(() => spark.remove(), life + 50);
        }
    };
    
    /** Animate an element, or skip it when the visitor asked for less motion */
    const animate = (element, keyframes, options) => calm ? null : element.animate(keyframes, options);
    
    /** Move an element into a new parent and let it travel there from where it was */
    const moveInto = (element, parent, { duration = 340, delay = 0 } = {}) => {
        const from = element.getBoundingClientRect();
        element.style.transform = '';
        element.classList.remove('held');
        parent.append(element);
        const to = element.getBoundingClientRect();
        const dx = from.left + from.width / 2 - to.left - to.width / 2;
        const dy = from.top + from.height / 2 - to.top - to.height / 2;
        element.classList.add('moving');
        animate(element, [
            { transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width})` },
            { transform: 'none' }
        ], { duration, delay, fill: 'backwards', easing: 'cubic-bezier(.25,1.35,.45,1)' });
        setTimeout(() => element.classList.remove('moving'), duration + delay);
    };
    
    const initialize = () => {
        layout();
        addEventListener('resize', layout);
        new MutationObserver(() => { makeSprites(); wake(); }).observe(root, { attributeFilter: ['data-theme'] });
        if (calm) return;
        addEventListener('pointermove', (event) => {
            pointer.x = event.clientX;
            pointer.y = event.clientY;
            if (event.pointerType === 'mouse') {
                lightTarget.x = (event.clientX / innerWidth) * 2 - 1;
                lightTarget.y = -1.15 + (event.clientY / innerHeight) * .5;
            }
            wake();
        }, { passive: true });
        const leave = () => { pointer.x = pointer.y = -999; wake(); };
        document.addEventListener('pointerleave', leave);
        addEventListener('pointerup', (event) => { if (event.pointerType !== 'mouse') leave(); });
    };
    
    const setTilt = (enabled) => {
        tiltEnabled = enabled;
        if (!enabled) {
            root.style.setProperty('--rx', '0deg');
            root.style.setProperty('--ry', '0deg');
        }
        wake();
    };
    
    return { initialize, wave, burst, animate, moveInto, setTilt, sleep, calm };
})();
