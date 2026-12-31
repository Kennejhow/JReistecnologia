(() => {
  const b=document.getElementById('demo-more'),p=document.getElementById('demo-picker');
  if(!b||!p)return;
  function show(open){p.hidden=!open;b.setAttribute('aria-expanded',String(open));b.textContent=open?'Ocultar opções de demonstração':'Ver mais demonstrações';}
  b.addEventListener('click',()=>show(p.hidden));
  const plan=new URLSearchParams(location.search).get('plano');show(plan==='profissional'||plan==='personalizado');
  const detail=document.querySelector('.video-expand');if(location.hash==='#portfolio'&&detail)detail.open=true;
})();
