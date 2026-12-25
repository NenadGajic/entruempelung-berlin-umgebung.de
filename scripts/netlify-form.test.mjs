import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'ultrahtml';
import { querySelectorAll } from 'ultrahtml/selector';

// Netlify discovers fields in the deployed HTML before client-side scripts run.
const html = readFileSync(new URL('../dist/anfrage/index.html', import.meta.url), 'utf8');
const page = parse(html);

function exactlyOne(root, selector) {
    const matches = querySelectorAll(root, selector);
    assert.equal(matches.length, 1, `Expected exactly one ${selector}`);
    return matches[0];
}

const form = exactlyOne(page, 'form#contact-form');

test('Netlify can identify the contact form and its submission name', () => {
    assert.equal(form.attributes.name, 'contact');
    assert.equal(form.attributes.method?.toUpperCase(), 'POST');
    assert.equal(form.attributes['data-netlify'], 'true');
    const hidden = exactlyOne(form, 'input[name="form-name"]');
    assert.equal(hidden.attributes.type, 'hidden');
    assert.equal(hidden.attributes.value, form.attributes.name);
});

test('the honeypot and reCAPTCHA placeholder are inside the contact form', () => {
    assert.equal(form.attributes['data-netlify-honeypot'], 'bot-field');
    exactlyOne(form, 'input[name="bot-field"]');
    assert.equal(form.attributes['data-netlify-recaptcha'], 'true');
    exactlyOne(form, 'div[data-netlify-recaptcha="true"]');
});

test('all contact and service fields are present in the static form', () => {
    const names = querySelectorAll(form, 'input, select, textarea').map(field => field.attributes.name);
    for (const name of [
        'name', 'email', 'nummer', 'service', 'wunschdatum', 'details',
        'plz', 'strasse', 'etage', 'aufzug', 'objekt', 'flaeche', 'entsorgungs_beschreibung',
        'abhol_plz', 'abhol_adresse', 'zustell_plz', 'zustell_adresse', 'gewicht', 'ware',
    ]) {
        assert.equal(names.filter(value => value === name).length, 1, `Expected one field named ${name}`);
    }
});
