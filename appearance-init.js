/* Kaydedilmiş temayı ilk çizimden önce uygula. */
(()=>{
 const colors={violet:['#e4def7','#292b58','light'],ocean:['#071729','#0b223d','dark'],forest:['#dceee2','#183e35','light'],sunset:['#fae2d3','#542f35','light'],coffee:['#1b120e','#332016','dark'],night:['#141622','#2a2544','dark']};
 let theme='violet',guest,cached,account;
 try{guest=JSON.parse(localStorage.getItem('yks-yolu-v1'))?.appearance?.theme;}catch{}
 try{cached=localStorage.getItem('yks-display-theme');account=localStorage.getItem('yks-active-account');}catch{}
 const valid=value=>Object.hasOwn(colors,value);
 theme=(account?[cached,guest]:[guest,cached]).find(valid)||theme;
 function apply(value){
  if(!valid(value))return;
  theme=value;
  const [background,bar,scheme]=colors[theme],root=document.documentElement;
  root.dataset.theme=theme;root.style.backgroundColor=background;root.style.colorScheme=scheme;
  document.querySelector('meta[name="theme-color"]').content=bar;
  try{localStorage.setItem('yks-display-theme',theme);}catch{}
 }
 window.YKSAppearance={apply,get theme(){return theme;}};
 apply(theme);
})();
