import { expect, test, type Page } from '@playwright/test';

const address = ['plz', 'strasse', 'etage', 'aufzug'];
const property = [...address, 'objekt', 'flaeche'];
const transport = ['abhol_plz', 'abhol_adresse', 'zustell_plz', 'zustell_adresse', 'gewicht', 'ware'];
const fields = {
    entruempelung: property,
    aufloesung: property,
    entsorgung: [...address, 'entsorgungs_beschreibung'],
    umzug: transport,
    transport,
};

async function checkFields(page: Page, expected: string[]) {
    for (const selector of [':visible', ':enabled']) {
        const controls = page.locator('.conditional-group [name]' + selector);
        const names = await controls.evaluateAll(elements => elements.map(el => el.getAttribute('name')));
        expect(names.sort(), selector).toEqual([...expected].sort());
    }
}

for (const [service, expected] of Object.entries(fields)) {
    test(`inquiry from /${service} preselects the correct fields`, async ({ page }) => {
        await page.goto('/' + service);
        await page.locator('.footer__cta').getByRole('link', { name: 'Kostenlose Besichtigung anfragen' }).click();
        await expect(page).toHaveURL('/anfrage?service=' + service);
        await expect(page.locator('#service')).toHaveValue(service);
        await checkFields(page, expected);
    });
}

test('unknown services start blank and switching excludes hidden fields from the form', async ({ page }) => {
    await page.goto('/anfrage?service=unknown');
    const service = page.locator('#service');
    await expect(service).toHaveValue('');
    await checkFields(page, []);
    await service.selectOption('umzug');
    await page.locator('#abhol_plz').fill('10115 Berlin');
    await service.selectOption('entsorgung');
    await checkFields(page, fields.entsorgung);
    const form = page.locator('#contact-form');
    expect(await form.evaluate((el: HTMLFormElement) => new FormData(el).has('abhol_plz'))).toBe(false);
});

test('appointment dates are optional and use the current Berlin day', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-07-01T22:01:00Z'));
    await page.goto('/anfrage');
    const date = page.locator('#wunschdatum');
    await expect(date).toHaveAttribute('min', '2026-07-02');
    await date.fill('2026-07-01');
    await expect(date).toHaveJSProperty('willValidate', true);
    expect(await date.evaluate((input: HTMLInputElement) => input.validity.rangeUnderflow)).toBe(true);
    for (const value of ['2026-07-02', '2026-07-03', '']) {
        await date.fill(value);
        expect(await date.evaluate((input: HTMLInputElement) => input.checkValidity())).toBe(true);
    }
});
