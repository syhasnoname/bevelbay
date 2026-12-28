// The desktop stays usable on its own. Only an embedded disk needs the host.
(() => {
  if(parent===window)return;
  const send=(action,extra)=>parent.postMessage({type:'baycity:'+action,...extra},'*');
  let details;
  const disk=window.bayDisk={
    paused:false,
    city:null,
    save(city){
      disk.city=city;
      send('save',{city});
    }
  };
  addEventListener('message',event=>{
    if(event.source!==parent)return;
    const message=event.data;
    switch(message?.type){
      case 'baycity:start':
        if(details)return;
        disk.city=message.city;
        details=installDiskControls(message.lang,()=>{
          disk.paused=true;
          silence();
          send('notes');
        },()=>send('exit'));
        send('loaded');
        break;
      case 'baycity:focus':
        document.querySelector('.rui-shortcut[data-app=city]').focus({preventScroll:true});
        break;
      case 'baycity:saved':
        toast('海湾市已保存 · '+dateName(s));
        ring([523,784]);
        break;
      case 'baycity:temporary':
        toast('浏览器存储不可用，仅本页可读档。');
        break;
      case 'baycity:resume':
        disk.paused=false;
        last=0;
        details?.focus({preventScroll:true});
        break;
      case 'baycity:stop':
        disk.paused=true;
        gameVisibility(false,'close');
        break;
    }
  });
  send('ready');
})();
