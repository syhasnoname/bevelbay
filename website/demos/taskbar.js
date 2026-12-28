window.installDiskControls=function(lang,showNotes,shutdown){
  const tray=document.querySelector('.tray')||document.querySelector('.rui-clock');
  const action=(name,label,handler)=>{
    const button=document.createElement('button');
    button.className='rui-btn disk-action '+name;
    button.textContent=label;
    button.onclick=handler;
    tray.before(button);
    return button;
  };
  const details=action('bb-details',lang?'Model & prompt':'模型与提示词',showNotes);
  details.prepend(BevelBay.icon('notes',16));
  action('bb-exit',lang?'Switch disk':'关机换盘',shutdown);
  const item=document.createElement('button');
  item.type='button';
  item.className='rui-menu-item disk-shutdown';
  item.innerHTML=`<svg width="28" height="28" viewBox="0 0 28 28" shape-rendering="crispEdges" aria-hidden="true">
    <path fill="#191421" d="M4 2h20v2h2v20h-2v2H4v-2H2V4h2z"/>
    <path fill="#941b25" d="M4 4h20v20H4z"/>
    <path fill="#de332f" d="M4 4h18v18H4z"/>
    <path fill="#ff9981" d="M4 4h18v2H6v16H4z"/>
    <path fill="white" d="M13 7h2v8h-2zM9 10h2v2H9v5h2v2h6v-2h2v-5h-2v-2h2v2h2v5h-2v2h-2v2h-6v-2H9v-2H7v-5h2z"/>
  </svg><span>${lang?'Shut down':'关机'}</span>`;
  item.onclick=shutdown;
  document.querySelector('.rui-start-menu').append(item);
  return details;
};
