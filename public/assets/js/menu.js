(function () {
    'use strict';

    const trigger = document.querySelector('.menu__bar-trigger');
    const popup = document.querySelector('#mobile-menu-popup');
    const desktop = document.querySelector('#mobilemenu');
    const mobile = desktop.cloneNode(true);
    mobile.removeAttribute('id');

    // Keep the cloned disclosure and its accessible relationship local to the dialog.
    mobile.querySelectorAll('.submenu-toggle').forEach(button => {
        const submenu = button.nextElementSibling;
        submenu.id = 'mobile-' + submenu.id;
        button.setAttribute('aria-controls', submenu.id);
    });
    popup.querySelector('.vertical_menu').append(mobile);

    function setupDisclosure(menu) {
        const button = menu.querySelector('.submenu-toggle');
        const item = button.parentElement;

        let hoverOnly = false;
        function expand(open, hover = false) {
            hoverOnly = hover;
            button.setAttribute('aria-expanded', String(open));
            item.classList.toggle('is-open', open);
        }

        button.addEventListener('click', () => expand(hoverOnly || !item.classList.contains('is-open')));
        item.addEventListener('keydown', event => {
            if (event.key === 'Escape' && item.classList.contains('is-open')) {
                event.preventDefault();
                expand(false);
                button.focus();
            }
        });

        if (menu === desktop) {
            item.addEventListener('pointerenter', event => {
                if (event.pointerType === 'mouse' && !item.classList.contains('is-open')) expand(true, true);
            });
            document.addEventListener('keydown', event => {
                if (event.key === 'Escape' && hoverOnly) expand(false);
            });
            item.addEventListener('pointerleave', () => {
                if (!item.contains(document.activeElement)) expand(false);
            });
            item.addEventListener('focusout', event => {
                if (!item.contains(event.relatedTarget)) expand(false);
            });
            document.addEventListener('click', event => {
                if (!item.contains(event.target)) expand(false);
            });
        }
        return () => expand(false);
    }

    const collapseDesktop = setupDisclosure(desktop);
    const collapseMobile = setupDisclosure(mobile);

    trigger.addEventListener('click', () => {
        popup.showModal();
        trigger.setAttribute('aria-expanded', 'true');
        popup.querySelector('.close').focus();
    });

    popup.querySelector('.close').addEventListener('click', () => popup.close());
    popup.addEventListener('click', event => {
        if (event.clientX > popup.getBoundingClientRect().right || event.target.closest('a')) {
            popup.close();
        }
    });
    popup.addEventListener('close', () => {
        collapseMobile();
        trigger.setAttribute('aria-expanded', 'false');
        if (trigger.getClientRects().length) trigger.focus();
    });

    window.matchMedia('(max-width: 991px)').addEventListener('change', () => {
        collapseDesktop();
        if (popup.open) popup.close();
    });
})();
