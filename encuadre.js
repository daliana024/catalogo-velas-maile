// Encuadre no destructivo en coordenadas relativas al lado visible.
function leerMarco(url){
 const valores=url?.split('#maile-v2=')[1]?.split(',').map(Number);
 if(valores?.length!==6||!valores.every(Number.isFinite))return null;
 const [w,h,x,y,a,k]=valores;
 if(Math.min(w,h)!==1||Math.max(w,h)>100||Math.abs(x)>200||Math.abs(y)>200||k<1||k>4)return null;
 return {w,h,x,y,a,k};
}
function sinMarco(url){return url.replace(/#maile-(?:v2|z)=.*$/,'')}
function conMarco(url,{w,h,x,y,a,k}){
 return sinMarco(url)+'#maile-v2='+[w,h,x,y,a,k].map(n=>Number(n.toFixed(7))).join(',');
}
function pintar(img,u){
 const box=img.parentElement;
 if(box && !box.id && !box.classList.contains('vecina'))box.style.position='relative';
 img.style.scale='none';
 const w=u.w||1,h=u.h||1;
 Object.assign(img.style,{position:'absolute',left:'50%',top:'50%',width:100*w+'%',height:100*h+'%',maxWidth:'none',borderRadius:'0',transformOrigin:'center',transform:'translate(-50%,-50%) translate('+100*u.x/w+'%,'+100*u.y/h+'%) rotate('+u.a+'deg) scale('+u.k+')'});
}