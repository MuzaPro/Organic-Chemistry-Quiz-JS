/**
 * Drag and drop
 * One set of pointer events covers mouse, pen and touch. A held reagent follows
 * the pointer on a spring, and an open slot pulls it in when it comes near.
 * Tapping a reagent (or pressing Enter on it) works too.
 */
const DragDrop = (() => {
    const DRAG_THRESHOLD = 6;   // pixels before a press becomes a drag
    const MAGNET_REACH = 1.15;  // pull distance, in slot widths
    const MAGNET_HOLD = .62;    // distance at which the slot takes over, in slot widths
    
    let options = null;
    let held = null;
    let ignoreClick = false;
    
    const center = (rect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    
    const press = (event) => {
        const key = event.target.closest('.key');
        if (!key || held || event.button !== 0 || !options.canMove()) return;
        ignoreClick = false;
        held = { key, id: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, active: false };
    };
    
    const pickUp = () => {
        Effects.setTilt(false);
        const { key } = held;
        key.getAnimations().forEach(animation => animation.cancel());
        const rect = key.getBoundingClientRect();
        Object.assign(held, {
            active: true, home: center(rect), width: rect.width,
            dx: 0, dy: 0, vx: 0, vy: 0, scale: 1, zone: null,
            wells: [...options.wells].map(well => ({ well, rect: well.getBoundingClientRect() }))
        });
        key.classList.add('held');
        key.setPointerCapture(held.id);
        options.onPickUp();
        requestAnimationFrame(follow);
    };
    
    // Find the slot in range and how strongly it pulls (0 to 1)
    const findMagnet = () => {
        let best = null;
        held.wells.forEach(({ well, rect }) => {
            const c = center(rect);
            const distance = Math.hypot(held.x - c.x, held.y - c.y) / rect.width;
            const pull = Math.max(0, Math.min(1, (MAGNET_REACH - distance) / (MAGNET_REACH - MAGNET_HOLD)));
            if (pull > 0 && (!best || pull > best.pull)) best = { well, c, pull, rect };
        });
        held.wells.forEach(({ well }) => well.style.setProperty('--pull', best && best.well === well ? best.pull : 0));
        return best;
    };
    
    const follow = () => {
        if (!held || !held.active) return;
        const magnet = findMagnet();
        const grip = magnet ? magnet.pull * magnet.pull * .88 : 0;
        const goalX = held.x + (magnet ? (magnet.c.x - held.x) * grip : 0) - held.home.x;
        const goalY = held.y + (magnet ? (magnet.c.y - held.y) * grip : 0) - held.home.y;
        
        const captured = magnet && magnet.pull === 1 ? magnet.well : null;
        if (captured && captured !== held.zone) options.onCapture();
        held.zone = captured;
        
        held.vx = (held.vx + (goalX - held.dx) * .24) * .64;
        held.vy = (held.vy + (goalY - held.dy) * .24) * .64;
        held.dx += held.vx;
        held.dy += held.vy;
        const size = magnet ? 1.08 + ((magnet.rect.width - 16) / held.width - 1.08) * grip : 1.08;
        held.scale += (size - held.scale) * .25;
        const lean = Math.max(-16, Math.min(16, held.vx * .55));
        held.key.style.transform = `translate(${held.dx}px, ${held.dy}px) rotate(${lean}deg) scale(${held.scale})`;
        requestAnimationFrame(follow);
    };
    
    const move = (event) => {
        if (!held || event.pointerId !== held.id) return;
        held.x = event.clientX;
        held.y = event.clientY;
        if (!held.active && Math.hypot(held.x - held.startX, held.y - held.startY) > DRAG_THRESHOLD) pickUp();
    };
    
    const release = (event) => {
        if (!held || event.pointerId !== held.id) return;
        const { key, active } = held;
        if (active) {
            const magnet = event.type === 'pointerup' ? findMagnet() : null;
            // Let go while a slot is pulling firmly and it takes the reagent
            const well = magnet && magnet.pull > .35 ? magnet.well : null;
            held.wells.forEach(item => item.well.style.removeProperty('--pull'));
            key.style.transform = `translate(${held.dx}px, ${held.dy}px) scale(${held.scale})`;
            ignoreClick = true;
            held = null;
            Effects.setTilt(true);
            options.onDrop(key, well);
        }
        held = null;
    };
    
    /**
     * @param {Object} settings
     * @param {NodeList} settings.wells - the slots
     * @param {Function} settings.canMove - whether reagents can be moved now
     * @param {Function} settings.onPickUp, settings.onCapture - for sounds
     * @param {Function} settings.onDrop - (key, well or null) after a drag
     * @param {Function} settings.onTap - (key) after a tap, click or Enter
     */
    const initialize = (settings) => {
        options = settings;
        document.addEventListener('pointerdown', press);
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', release);
        document.addEventListener('pointercancel', release);
        document.addEventListener('click', (event) => {
            const key = event.target.closest('.key');
            if (ignoreClick) { ignoreClick = false; return; }
            if (key && options.canMove()) options.onTap(key);
        });
    };
    
    return { initialize };
})();
