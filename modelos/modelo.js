const form=document.querySelector('[data-demo-form]');
if(form){
 form.addEventListener('submit',event=>{
   event.preventDefault();
   const select=form.querySelector('select');
   const output=form.querySelector('[role="status"]');
   if(!select.value){output.textContent='Escolha uma opção para continuar.';return;}
   output.textContent=form.dataset.confirmation+' Nenhum pedido, agendamento ou mensagem real foi enviado.';
 });
}
for(const link of document.querySelectorAll('[data-choice]')){
 link.addEventListener('click',()=>{
  const select=form.querySelector('select');
  if([...select.options].some(o=>o.value===link.dataset.choice))select.value=link.dataset.choice;
 });
}
