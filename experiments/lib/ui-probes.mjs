// What a person sees: the project's own React app, built for production, in a real browser.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { WRONG, RIGHT, forDatabase } from './programs.mjs';

const PASSWORD = 'Abcdef1!';
const luminance = (rgb) => {
  const [r, g, b] = rgb.map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const onBlack = (rgb) => Number(((luminance(rgb) + 0.05) / 0.05).toFixed(1));

export async function probeUi(lane, browser, spelling) {
  const out = {};
  await lane.db.collection('users').dropIndex('problemSolved_1').catch(() => {});
  const admin = await lane.admin('Uiadmin');
  await lane.judge({});
  await lane.services({});
  await admin.post('/problem/create', forDatabase(spelling, { title: 'Add Two Numbers' }));
  const problem = (await admin.get('/problem/getAllProblem')).data.find((p) => p.title === 'Add Two Numbers')._id;

  const open = async (options = {}) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 760 }, colorScheme: 'dark', ...options });
    const page = await context.newPage();
    // The code editor is loaded from a CDN; serve the same version from node_modules instead.
    await page.route('https://cdn.jsdelivr.net/**', (route) => {
      const file = join(lane.dir, 'frontend/node_modules/monaco-editor/min', route.request().url().split('/min/')[1]?.split('?')[0] ?? 'missing');
      return existsSync(file) ? route.fulfill({ path: file }) : route.abort();
    });
    page.problems = [];
    page.on('pageerror', (e) => page.problems.push(e.message));
    page.alerts = [];
    page.on('dialog', (d) => (page.alerts.push(d.message()), d.accept()));
    return page;
  };
  const shown = (page) => page.evaluate(() => document.getElementById('root').innerText.trim());
  const lines = async (page) => (await shown(page)).split('\n').map((l) => l.trim()).filter(Boolean);
  const settle = (page, ms = 500) => page.waitForTimeout(ms);
  const press = (page, name) => page.click(`button:text-is("${name}")`);
  const signIn = async (page, email) => {
    await page.goto(`${lane.web}/login`);
    await page.fill('input[type=email]', email);
    await page.fill('input[type=password]', PASSWORD);
    await page.click('button[type=submit]');
    await page.waitForURL(`${lane.web}/`);
    await settle(page);
  };
  const openProblem = async (page) => {
    await page.click(`a[href="/problem/${problem}"]`);
    await page.waitForSelector('.monaco-editor .view-lines', { timeout: 15_000 });
    await settle(page);
  };
  const code = (page) => page.evaluate(() => window.monaco.editor.getModels()[0].getValue());
  const write = async (page, value) => {
    await page.evaluate((v) => window.monaco.editor.getModels()[0].setValue(v), value);
    await settle(page, 100);
  };

  const forms = async () => {
    const page = await open();
    await page.goto(`${lane.web}/signup`);
    await settle(page);
    await page.fill('input[type=text]', 'Weak');
    await page.fill('input[type=email]', 'weak2@example.com');
    await page.fill('input[type=password]', 'password1');
    const [reply] = await Promise.all([page.waitForResponse((r) => r.url().includes('/register')), page.click('button[type=submit]')]);
    await settle(page);
    out.weakPassword = { serverSays: `${reply.status()} ${await reply.text()}`, pageMentionsPassword: (await lines(page)).some((l) => /week|weak|strong/i.test(l)) };
    await page.goto(`${lane.web}/login`);
    await settle(page);
    await page.fill('input[type=email]', admin.email);
    await page.fill('input[type=password]', 'Wrong123!');
    await page.click('button[type=submit]');
    await settle(page, 700);
    out.failedSignIn = { pageShows: await lines(page), emailBox: await page.inputValue('input[type=email]') };
  };

  const adminPages = async () => {
    const page = await open();
    await signIn(page, admin.email);
    const link = async () => (await page.locator('a[href="/admin"]').count()) === 1;
    out.adminLink = { rightAfterSignIn: await link() };
    await page.reload();
    await settle(page, 700);
    out.adminLink.afterRefresh = await link();
    out.tokenReadableByScripts = (await page.evaluate(() => document.cookie)).startsWith('token=');
    await page.goto(`${lane.web}/admin/create`);
    await settle(page, 800);
    out.openingAdminPageDirectly = { asked: '/admin/create', landedOn: new URL(page.url()).pathname };
    const toAdmin = async () => {
      await page.goto(lane.web);
      await settle(page, 700);
      await page.locator('a[href="/admin"]').evaluate((a) => a.click());
      await settle(page, 200);
    };
    await toAdmin();
    await page.click('a[href="/admin/update"]');
    await settle(page, 300);
    out.updateProblemPage = await shown(page);
    await toAdmin();
    await page.click('a[href="/admin/delete"]');
    await page.waitForSelector('td span.badge');
    out.easyBadge = (await page.locator('td span.badge').first().getAttribute('class')).replace('badge ', '');
    await toAdmin();
    await page.click('a[href="/admin/create"]');
    await page.fill('input[name=title]', 'From The Form');
    await page.fill('textarea[name=description]', 'Print the sum of two integers.');
    await page.click('text=Add Visible Case');
    await page.fill('input[name="visibleTestCases.0.input"]', '2 3');
    await page.fill('input[name="visibleTestCases.0.output"]', '5');
    await page.fill('textarea[name="visibleTestCases.0.explanation"]', 'Two plus three.');
    await page.click('text=Add Hidden Case');
    await page.fill('input[name="hiddenTestCases.0.input"]', '1 1');
    await page.fill('input[name="hiddenTestCases.0.output"]', '2');
    for (const [i, language] of ['cpp', 'java', 'javascript'].entries()) {
      await page.fill(`textarea[name="startCode.${i}.initialCode"]`, `// ${language} starter from the form`);
      await page.fill(`textarea[name="referenceSolution.${i}.completeCode"]`, RIGHT[language]);
    }
    const saved = page.waitForResponse((r) => r.url().includes('/problem/create'));
    await page.click('button[type=submit]');
    await saved;
    await settle(page, 700);
    out.createForm = { alert: page.alerts.at(-1) };
    const created = page.locator('a:text-is("From The Form")');
    if (await created.count()) {
      await created.click();
      await page.waitForSelector('.monaco-editor .view-lines', { timeout: 15_000 });
      await settle(page);
      out.createForm.explanationShown = (await lines(page)).find((l) => l.startsWith('Explanation'));
      out.createForm.starterCode = await code(page);
    }
  };

  const solving = async () => {
    const solver = await lane.visitor('Uisolver');
    const page = await open();
    await signIn(page, solver.email);
    await openProblem(page);
    out.explanationLine = (await lines(page)).find((l) => l.startsWith('Explanation'));
    await press(page, 'Solutions');
    out.solutionsBeforeSolving = (await lines(page)).filter((l) => l.startsWith('Add Two Numbers - ')).length;
    await press(page, 'Editorial');
    out.editorialWithoutVideo = (await lines(page)).filter((l) => /^(NaN|\d+):/.test(l));
    await write(page, '// an hour of work');
    await press(page, 'Java');
    await settle(page);
    await press(page, 'JavaScript');
    await settle(page);
    out.codeAfterSwitchingLanguage = await code(page);
    await write(page, WRONG);
    await press(page, 'Submit');
    await page.waitForSelector('text=Test Cases Passed');
    out.wrongAnswerShows = (await shown(page)).split('Submission Result')[1].trim().split(/\n+/);
    await page.goto(lane.web);
    await settle(page, 800);
    out.badgeAfterOnlyAWrongAnswer = (await lines(page)).includes('Solved');
  };

  const failures = async () => {
    const newcomer = await lane.visitor('Uinewcomer');
    const page = await open();
    await signIn(page, newcomer.email);
    await openProblem(page);
    await press(page, 'Submissions');
    await settle(page, 800);
    out.emptyHistory = { pageShows: (await lines(page)).filter((l) => /submission/i.test(l) || l === '').slice(-1)[0] ?? '', blankPage: (await shown(page)) === '', error: page.problems.at(-1) ?? null };
    await page.goto(lane.web);
    await settle(page, 700);
    await openProblem(page);
    // Only this page's calls fail, as if the judge had refused them.
    await page.route('**/api/submission/**', (route) => route.fulfill({ status: 500, body: 'Internal Server Error' }));
    await press(page, 'Submit');
    await settle(page);
    out.submitWhenJudgeFails = (await shown(page)).split('Submission Result')[1].trim();
    await press(page, 'Code');
    await settle(page);
    page.problems.length = 0;
    await press(page, 'Run');
    await settle(page, 700);
    out.runWhenJudgeFails = { blankPage: (await shown(page)) === '', error: page.problems.at(-1) ?? null };
  };

  const chat = async () => {
    const asker = await lane.visitor('Uiasker');
    const page = await open();
    await signIn(page, asker.email);
    await openProblem(page);
    const bodies = [];
    page.on('request', (r) => r.url().endsWith('/ai/chat') && bodies.push(r.postDataJSON().messages.map((m) => `${m.role}: ${m.parts[0].text}`)));
    await press(page, 'ChatAI');
    for (const question of ['Is a hash map useful here?', 'What about negatives?']) {
      const answered = page.waitForResponse((r) => r.url().endsWith('/ai/chat'));
      await page.fill('input[placeholder="Ask me anything"]', question);
      await page.keyboard.press('Enter');
      await answered;
      await settle(page, 200);
    }
    out.chatRequests = bodies;
  };

  const looks = async () => {
    const viewer = await lane.visitor('Uiviewer');
    out.titleContrastOnBlack = {};
    for (const colorScheme of ['light', 'dark']) {
      const page = await open({ colorScheme });
      await signIn(page, viewer.email);
      const rgb = await page.evaluate(() => {
        const paint = document.createElement('canvas').getContext('2d');
        paint.fillStyle = getComputedStyle(document.querySelector('.card-title a')).color;
        paint.fillRect(0, 0, 1, 1);
        return [...paint.getImageData(0, 0, 1, 1).data].slice(0, 3);
      });
      out.titleContrastOnBlack[colorScheme] = onBlack(rgb);
    }
    const phone = await open({ viewport: { width: 390, height: 780 } });
    await signIn(phone, viewer.email);
    await phone.goto(`${lane.web}/problem/${problem}`);
    await phone.waitForSelector('.w-1\\/2');
    out.panelsOnA390pxPhone = await phone.evaluate(() => [...document.querySelectorAll('.w-1\\/2')].map((e) => Math.round(e.getBoundingClientRect().width)));
  };

  await Promise.all([forms(), adminPages(), solving(), failures(), chat(), looks()]);

  // Last, because it can stop the server: one person asks the tutor while the AI service refuses,
  // and somebody else reloads their page.
  const [asker, reader] = await Promise.all([lane.visitor('Uifirst'), lane.visitor('Uisecond')]);
  const [asking, reading] = [await open(), await open()];
  await signIn(asking, asker.email);
  await openProblem(asking);
  await signIn(reading, reader.email);
  await lane.services({ mode: 'refuse' });
  await press(asking, 'ChatAI');
  await asking.fill('input[placeholder="Ask me anything"]', 'Any hint?');
  await asking.keyboard.press('Enter');
  await settle(asking, 1000);
  await reading.goto(`${lane.web}/`);
  await settle(reading, 1500);
  out.somebodyElseAfterAiRefusal = { askerSees: (await lines(asking)).filter((l) => /AI Chatbot/.test(l))[0] ?? null, readerLandsOn: new URL(reading.url()).pathname };
  return out;
}
