// Optional browser smoke test using the same isolated fixture as system.test.js.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

module.exports = async function browserSmoke({base,password,roomId}) {
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'});
  try {
    const pages = {};
    for (const [role, identifier] of Object.entries({admin:'admin@example.test',teacher:'TT1001',student:'STU1001'})) {
      const page = pages[role] = await browser.newPage();
      page.setDefaultTimeout(10000);
      page.on('pageerror', error => console.warn(role, error.message));
      await page.route('**/*', route => route.request().url().startsWith(base+'/') ? route.continue() : route.abort());
      await page.goto(base+'/pages/auth/login.html');
      await page.fill('#indexNo',identifier);
      await page.fill('#password',password);
      await page.click('.login-btn');
      await page.waitForURL(base+'/pages/'+role+'/'+role+'-dashboard.html');
      console.info(role,'dashboard reached');
      if (role === 'admin') {
        await page.waitForFunction(()=>document.querySelector('#totalKids')?.textContent==='1');
        await page.click('a[href="#kids"]');
        await page.waitForFunction(()=>document.querySelector('#totalStudents')?.textContent==='1');
        await page.goto(base+'/pages/admin/media-gallery.html');
        await page.waitForSelector('.media-card');
        continue;
      }
      await page.goto(base+'/pages/'+role+'/'+role+'-gallery.html');
      await page.click('.folder-card');
      await page.waitForSelector('#folderModal .gallery-item');
      await page.locator('#folderModal .gallery-item').first().hover();
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.locator(role==='teacher'?'.image-download-icon':'.photo-download-btn').first().click()
      ]);
      assert.equal(download.suggestedFilename(),'demo.png');
      await page.addScriptTag({url:base+'/socket.io/socket.io.js'});
      await page.evaluate(()=>new Promise((resolve,reject)=>{
        window.chat = io({auth:{token:localStorage.getItem('token')}});
        chat.once('connect',()=>resolve(true));
        chat.once('connect_error',reject);
      }));
    }
    await pages.teacher.evaluate(()=>{
      window.delivery = new Promise(resolve=>{
        chat.once('message',data=>resolve(data.message.content));
        setTimeout(()=>resolve(null),5000);
      });
    });
    await pages.student.evaluate(roomId=>{chat.emit('sendMessage',{roomId,content:'Demo chat'});},roomId);
    assert.equal(await pages.teacher.evaluate(()=>window.delivery),'Demo chat');
    console.info('Gallery downloads and Socket.IO delivery passed');
  } finally {
    await browser.close();
  }
};
