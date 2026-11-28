import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const task=await taskSpace('CTF reveal verification'),page=(await task.pages())[0];
console.log({spaceId:task.spaceId});
await page.goto('data:text/html,'+encodeURIComponent(`<!doctype html><style>.concealed{display:none}</style>
<form id="form"><input id="token" name="csrf" type="hidden" value="keep-token"><input id="keptHint" name="custom" type="hidden" placeholder="Original hint"><input name="visible" id="visible"><textarea name="comment" class="concealed" id="comment"></textarea><div style="opacity:0"><input name="transparentToken" id="transparent"></div><div id="formHelp" hidden>Form hint</div><div class="concealed" id="formGroup"><input id="nested" value="nested"></div></form>
<input id="external" form="form" type="hidden" value="outside-form">
<section id="other" hidden>Unrelated panel</section><div id="cssOther" class="concealed">Unrelated CSS content</div><dialog id="dialog">Dialog</dialog>
<div class="code-formatter-toolbar"><input id="extensionInput" type="hidden"></div>`));
await page.evaluate(()=>{
 window.chrome={storage:{local:{get:async()=>({prefs:{reveal:true}})},onChanged:{addListener(){}}},runtime:{sendMessage:async()=>({})}};
});
for(const file of ['dom-guard.js','page.js'])await page.evaluate(await readFile(new URL('../'+file,import.meta.url),'utf8'));
await page.evaluate(async()=>{await CTFPageReady;await CTFPage.ready;});
assert.equal(await page.evaluate(()=>document.querySelector('#token').type),'text');
assert.equal(await page.evaluate(()=>document.querySelector('#token').value),'keep-token');
assert.equal(await page.evaluate(()=>document.querySelector('#token').placeholder),'csrf','Prefer name over id for revealed fields');
assert.equal(await page.evaluate(()=>document.querySelector('#external').placeholder),'external','Fall back to id');
assert.equal(await page.evaluate(()=>document.querySelector('#nested').placeholder),'nested','Include fields hidden by an ancestor');
assert.equal(await page.evaluate(()=>document.querySelector('#comment').placeholder),'comment','Include CSS-hidden textareas');
assert.equal(await page.evaluate(()=>document.querySelector('#transparent').placeholder),'transparentToken','Include fields hidden by transparent ancestors');
assert.equal(await page.evaluate(()=>document.querySelector('#keptHint').placeholder),'Original hint','Preserve page placeholders');
assert.equal(await page.evaluate(()=>document.querySelector('#visible').hasAttribute('placeholder')),false,'Do not annotate visible fields');
assert.equal(await page.evaluate(()=>document.querySelector('#external').type),'text','Include native form-associated fields outside the form');
assert.equal(await page.evaluate(()=>document.querySelector('#formHelp').hidden),false);
assert.notEqual(await page.evaluate(()=>getComputedStyle(document.querySelector('#formGroup')).display),'none');
assert.equal(await page.evaluate(()=>document.querySelector('#other').hidden),true,'Default must preserve unrelated hidden content, including existing reveal:true settings');
assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#cssOther')).display),'none');
assert.equal(await page.evaluate(()=>document.querySelector('#dialog').open),false);
assert.equal(await page.evaluate(()=>CTFPage.state().prefs.revealAll),false);
await page.evaluate(()=>CTFPage.configure({revealAll:true}));
assert.equal(await page.evaluate(()=>document.querySelector('#other').hidden),false);
assert.notEqual(await page.evaluate(()=>getComputedStyle(document.querySelector('#cssOther')).display),'none');
assert.equal(await page.evaluate(()=>document.querySelector('#dialog').open),true);
assert.equal(await page.evaluate(()=>document.querySelector('#extensionInput').type),'hidden','Keep extension UI protected in both reveal modes');
await page.evaluate(()=>CTFPage.configure({revealAll:false}));
assert.equal(await page.evaluate(()=>document.querySelector('#other').hidden),true);
assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#cssOther')).display),'none');
assert.equal(await page.evaluate(()=>document.querySelector('#token').type),'text');
await page.evaluate(()=>{
 const field=document.createElement('input');field.id='lateField';field.type='hidden';document.querySelector('#form').append(field);
 const panel=document.createElement('section');panel.id='lateOther';panel.hidden=true;document.body.append(panel);
});
await page.waitForFunction(()=>document.querySelector('#lateField').type==='text');
assert.equal(await page.evaluate(()=>document.querySelector('#lateField').placeholder),'lateField');
assert.equal(await page.evaluate(()=>document.querySelector('#lateOther').hidden),true);
await page.evaluate(()=>document.body.append(document.querySelector('#lateField')));
await page.waitForFunction(()=>document.querySelector('#lateField').type==='hidden');
await page.evaluate(()=>document.querySelector('#external').removeAttribute('form'));
await page.waitForFunction(()=>document.querySelector('#external').type==='hidden');
await page.evaluate(()=>document.querySelector('#external').setAttribute('form','form'));
await page.waitForFunction(()=>document.querySelector('#external').type==='text');
await page.evaluate(()=>CTFPage.configure({reveal:false}));
assert.equal(await page.evaluate(()=>document.querySelector('#token').type),'hidden');
assert.equal(await page.evaluate(()=>document.querySelector('#formHelp').hidden),true);
assert.equal(await page.evaluate(()=>document.querySelector('#token').hasAttribute('placeholder')),false,'Remove generated placeholders when reveal is disabled');
assert.equal(await page.evaluate(()=>document.querySelector('#keptHint').placeholder),'Original hint');
await page.evaluate(()=>CTFPage.configure({revealAll:true}));
assert.equal(await page.evaluate(()=>document.querySelector('#token').type),'hidden','The two reveal options are independent');
assert.equal(await page.evaluate(()=>document.querySelector('#other').hidden),false);
console.log('PASS: form-only defaults, existing preference migration, external associated fields, dynamic forms, optional other content, restoration, and extension UI protection.');
