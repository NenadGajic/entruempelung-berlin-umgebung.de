(function () {
    'use strict';

    const banner = document.querySelector('.banner__one');
    if (!banner || !window.Swiper) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const control = banner.querySelector('.banner-motion');
    const slider = new window.Swiper('.banner-slider', {
        slidesPerView: 1,
        speed: motion.matches ? 0 : 1000,
        effect: 'fade',
        fadeEffect: { crossFade: true },
        autoplay: {
            enabled: !motion.matches,
            delay: 5500,
            disableOnInteraction: true,
        },
        pagination: {
            el: '.banner-pagination',
            clickable: true,
            bulletElement: 'button',
        },
        a11y: {
            paginationBulletMessage: 'Folie {{index}} anzeigen',
            slideLabelMessage: '{{index}} von {{slidesLength}}',
        },
    });

    function syncControl() {
        const running = slider.autoplay.running;
        control.textContent = running ? 'Pause' : 'Start';
        control.setAttribute('aria-label', running ? 'Pause der Diashow' : 'Start der Diashow');
        slider.wrapperEl.setAttribute('aria-live', running ? 'off' : 'polite');
    }

    function updateSlides() {
        slider.slides.forEach((slide, index) => {
            slide.inert = index !== slider.activeIndex;
            slide.querySelectorAll('[data-animation]').forEach(element => {
                const animate = !slide.inert && !motion.matches;
                element.classList.toggle('animated', animate);
                element.classList.toggle(element.dataset.animation, animate);
                element.style.animationDelay = animate ? element.dataset.delay : '';
            });
        });
    }

    slider.on('slideChange', updateSlides);
    slider.on('autoplayStart', syncControl);
    slider.on('autoplayStop', syncControl);
    control.hidden = false;
    control.addEventListener('click', () => {
        if (slider.autoplay.running) slider.autoplay.stop();
        else slider.autoplay.start();
    });
    banner.addEventListener('focusin', event => {
        if (event.target !== control || control.matches(':focus-visible')) slider.autoplay.stop();
    });
    motion.addEventListener('change', () => {
        slider.params.speed = motion.matches ? 0 : 1000;
        if (motion.matches) slider.autoplay.stop();
        updateSlides();
    });

    updateSlides();
    syncControl();
})();
