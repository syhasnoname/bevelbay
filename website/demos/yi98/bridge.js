(() => {
  if(parent===window){bootYi();return}
  const send=action=>parent.postMessage({type:'yi98:'+action},'*');
  let details;
  addEventListener('message',event=>{
    if(event.source!==parent)return;
    const message=event.data;
    switch(message?.type){
      case 'yi98:start':
        if(details)return;
        bootYi(message);
        details=installDiskControls(message.lang,()=>send('notes'),()=>send('exit'));
        send('loaded');
        break;
      case 'yi98:focus': document.querySelector('.rui-window[data-app=readme]')?.focus({preventScroll:true});break;
      case 'yi98:resume': details?.focus({preventScroll:true});break;
      case 'yi98:stop': window.dispatchEvent(new Event('yi98:stop'));break;
    }
  });
  send('ready');
})();
