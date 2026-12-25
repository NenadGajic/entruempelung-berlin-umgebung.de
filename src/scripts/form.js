(function () {
    'use strict';

    const SELECTORS = {
        serviceField: '#service',
        conditionalGroup: '.conditional-group',
        contactForm: '#contact-form',
    };

    const FORM_REQUEST_TIMEOUT_MS = 15000;

    // Swedish date formatting gives the YYYY-MM-DD required by date inputs.
    const berlinDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' });
    const appointment = document.getElementById('wunschdatum');

    function updateAppointmentDate() {
        appointment.min = berlinDate.format(new Date());
        appointment.setCustomValidity(appointment.validity.rangeUnderflow
            ? 'Bitte wählen Sie heute oder einen späteren Tag als Wunschdatum.'
            : '');
    }

    function updateServiceDependentFields() {
        const serviceField = document.querySelector(SELECTORS.serviceField);
        if (!serviceField) {
            return;
        }

        const selectedService = serviceField.value;

        const groups = document.querySelectorAll(SELECTORS.conditionalGroup);
        groups.forEach(function (group) {
            const services = (group.dataset.service || '').split(',');
            const isVisible = selectedService !== '' && services.includes(selectedService);
            group.style.display = isVisible ? '' : 'none';

            const controls = group.querySelectorAll('input, select, textarea');
            controls.forEach(function (control) {
                control.disabled = !isVisible;
            });
        });
    }

    function preselectServiceFromQuery() {
        const serviceField = document.querySelector(SELECTORS.serviceField);
        if (!serviceField) {
            return;
        }

        const selectedService = new URLSearchParams(window.location.search).get('service');
        const allowed = Array.from(serviceField.options).some(
            option => !option.disabled && option.value === selectedService
        );
        if (allowed) {
            serviceField.value = selectedService;
        }
    }

    function setMessage(element, message) {
        if (!element) {
            return;
        }

        if (!message) {
            element.style.display = 'none';
            element.textContent = '';
            return;
        }

        element.style.display = 'block';
        element.textContent = message;
    }

    function setSubmitButtonLoadingState(button, isLoading, defaultHtml) {
        if (!button) {
            return;
        }

        button.disabled = isLoading;

        if (isLoading) {
            button.setAttribute('aria-disabled', 'true');
            button.setAttribute('aria-busy', 'true');
            button.textContent = 'Wird gesendet...';
            return;
        }

        button.removeAttribute('aria-disabled');
        button.removeAttribute('aria-busy');
        button.innerHTML = defaultHtml;
    }

    function getFieldDisplayName(field, form) {
        if (!field) {
            return '';
        }

        if (field.id && form) {
            const label = form.querySelector('label[for="' + field.id + '"]');
            if (label) {
                return label.textContent.trim();
            }
        }

        return field.getAttribute('name') || '';
    }

    function getMissingRequiredFieldLabels(form) {
        const requiredFields = form.querySelectorAll('[required][name]');
        const missingLabels = [];

        requiredFields.forEach(function (field) {
            const value = field.value;
            const isMissing = typeof value === 'string' ? value.trim() === '' : !value;

            if (!isMissing) {
                return;
            }

            const label = getFieldDisplayName(field, form);
            if (label && !missingLabels.includes(label)) {
                missingLabels.push(label);
            }
        });

        return missingLabels;
    }

    async function fetchWithTimeout(url, options, timeoutMs) {
        if (typeof window.AbortController !== 'function') {
            return window.fetch(url, options);
        }

        const controller = new window.AbortController();
        const timeoutId = window.setTimeout(function () {
            controller.abort();
        }, timeoutMs);

        const requestOptions = Object.assign({}, options, {
            signal: controller.signal,
        });

        try {
            return await window.fetch(url, requestOptions);
        } finally {
            window.clearTimeout(timeoutId);
        }
    }

    function buildEncodedFormPayload(form) {
        const formData = new FormData(form);

        if (!formData.get('form-name')) {
            formData.set('form-name', form.getAttribute('name') || 'contact');
        }

        const filteredEntries = Array.from(formData.entries()).filter(function (entry) {
            const key = entry[0];
            const value = entry[1];

            if (key === 'form-name') {
                return true;
            }

            if (typeof value !== 'string') {
                return true;
            }

            return value.trim() !== '';
        });

        return new URLSearchParams(filteredEntries).toString();
    }

    function handleContactFormSubmit(event) {
        // A form left open overnight may have passed native validation with yesterday's minimum.
        updateAppointmentDate();
        if (!appointment.reportValidity()) {
            event.preventDefault();
            return;
        }

        if (typeof window.fetch !== 'function') {
            return;
        }

        event.preventDefault();

        const form = event.target;
        const submitButton = document.getElementById('form-submit-button');
        const formError = document.getElementById('form-error');
        const formStatus = document.getElementById('form-status');
        const formSuccess = document.getElementById('form-success');
        const submitButtonHtml = submitButton ? submitButton.innerHTML : '';

        if (submitButton && submitButton.disabled) {
            return;
        }

        setMessage(formError, '');
        if (formSuccess) {
            formSuccess.style.display = 'none';
        }

        const requiredFields = form.querySelectorAll('[required][name]');
        requiredFields.forEach((field) => {
            if (field.validity?.valid) {
                field.removeAttribute('aria-invalid');
            } else {
                field.setAttribute('aria-invalid', 'true');
            }
        });

        if (!form.checkValidity()) {
            const missingRequiredFields = getMissingRequiredFieldLabels(form);
            const messageBase = 'Bitte füllen Sie alle Pflichtfelder aus.';
            const message = missingRequiredFields.length
                ? messageBase + ' Fehlend: ' + missingRequiredFields.join(', ') + '.'
                : messageBase;

            setMessage(formStatus, '');
            setMessage(formError, message);

            const firstInvalid = requiredFields[0]?.validity?.valid === false ? requiredFields[0] : form.querySelector(':invalid');
            firstInvalid?.focus();

            form.reportValidity();
            return;
        }

        setMessage(formStatus, 'Ihre Anfrage wird gesendet...');
        setSubmitButtonLoadingState(submitButton, true, submitButtonHtml);

        const payload = buildEncodedFormPayload(form);

        fetchWithTimeout('/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: payload,
        }, FORM_REQUEST_TIMEOUT_MS)
            .then(function (response) {
                if (!response.ok) {
                    throw new Error('Request failed');
                }

                form.style.display = 'none';
                setMessage(formStatus, '');

                if (formSuccess) {
                    formSuccess.style.display = 'block';
                    formSuccess.querySelector('h2').focus({ preventScroll: true });
                    formSuccess.scrollIntoView({ block: 'center', behavior: 'instant' });
                }
            })
            .catch(function (error) {
                setMessage(formStatus, '');
                const message = error && error.name === 'AbortError'
                    ? 'Die Anfrage hat zu lange gedauert. Bitte versuchen Sie es erneut.'
                    : 'Beim Senden Ihrer Anfrage ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut.';
                setMessage(formError, message);
                setSubmitButtonLoadingState(submitButton, false, submitButtonHtml);
            });
    }

    function initializeContactForm() {
        const serviceField = document.querySelector(SELECTORS.serviceField);
        if (serviceField) {
            serviceField.addEventListener('change', updateServiceDependentFields);
            preselectServiceFromQuery();
            updateServiceDependentFields();
        }

        const contactForm = document.querySelector(SELECTORS.contactForm);
        if (contactForm) {
            updateAppointmentDate();
            appointment.addEventListener('focus', updateAppointmentDate);
            appointment.addEventListener('input', updateAppointmentDate);
            window.addEventListener('pageshow', updateAppointmentDate);
            window.addEventListener('focus', updateAppointmentDate);
            contactForm.addEventListener('submit', handleContactFormSubmit);
        }
    }

    document.addEventListener('DOMContentLoaded', initializeContactForm);
})();
