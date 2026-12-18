import test from 'node:test';
import assert from 'node:assert/strict';
import {publicCampaignContext,publicLinkEvent,publicEventPayload} from '../js/public-measurement.js';
import {createAnalyticsConsent} from '../js/analytics-consent.js';

test('daily labels require fixed campaign, source and medium',()=>{
  const base='?utm_source=tiktok&utm_medium=organic_social&utm_campaign=rb30&utm_content=';
  assert.equal(publicCampaignContext(base+'d30').campaign_content,'d30');
  for(const value of ['d31','d01&utm_content=d02','contact@example.com','d00'])
    assert.equal(publicCampaignContext(base+value).campaign_content,undefined);
  assert.deepEqual(publicCampaignContext('?utm_content=d01'),{});
  assert.equal(publicCampaignContext(base.replace('rb30','host_demo')+'d01').campaign_content,undefined);
});
test('trial and general login intent remain distinct',()=>{
  const base='https://www.rendimentobb.it/tool/';
  assert.equal(publicLinkEvent('/login/',base).name,'login_entry_click');
  assert.equal(publicLinkEvent('/login/?intent=investor-trial',base).name,'trial_entry_click');
  assert.equal(publicLinkEvent('https://example.com/login/',base),null);
});
for(const event of ['simulation_rendered','mortgage_transfer','login_entry_click']){
  test(event+' requires consent and excludes financial data',()=>{
    const args={language:'en',uid:'private',price:33};
    assert.deepEqual(publicEventPayload(event,args),{language:'en'});
    const window={location:new URL('https://www.rendimentobb.it/tool/')};
    const document={cookie:'',head:{appendChild(){}},createElement(){return {}}};
    const manager=createAnalyticsConsent({window,document});
    assert.equal(manager.track(event,args),false);
    manager.setChoice('granted');
    assert.equal(manager.track(event,args),true);
    manager.setChoice('denied');
    assert.equal(manager.track(event,args),false);
  });
}
