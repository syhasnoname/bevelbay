(() => {
  if(parent===window)return;
  const send=action=>parent.postMessage({type:'desktop98:'+action},'*');
  let details;
  addEventListener('message',event=>{
    if(event.source!==parent)return;
    const message=event.data;
    switch(message?.type){
      case 'desktop98:start':
        if(details)return;
        window.savedNote=message.note||'';
        details=installDiskControls(message.lang,()=>send('notes'),()=>send('exit'));
        send('loaded');
        break;
      case 'desktop98:focus': document.querySelector('.rui-start').focus({preventScroll:true});break;
      case 'desktop98:resume': details?.focus({preventScroll:true});break;
      case 'desktop98:stop': window.dispatchEvent(new Event('desktop-shutdown'));break;
    }
  });
  send('ready');
})();
