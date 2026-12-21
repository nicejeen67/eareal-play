const endpoint='https://qmrllyxywogwwoenxajb.supabase.co/functions/v1/eareal-api';
export async function edgeFetch(path,options={}){
 const key=path.startsWith('/api/admin/')?'eareal.edge.admin':'eareal.edge.player';
 const headers=new Headers(options.headers);
 const publicKey='sb_publishable_EgVso9yyYAL1l5eP9cN-yQ_Eg3Dt0_c';
 headers.set('apikey',publicKey);
 headers.set('Authorization','Bearer '+publicKey);
 const session=sessionStorage.getItem(key);
 if(session)headers.set('x-eareal-session',session);
 const response=await fetch(endpoint+path.slice(4),{...options,headers,credentials:'omit',cache:'no-store'});
 if(response.ok&&/\/(login|register)$/.test(path)){
  const value=await response.clone().json();
  if(value.session)sessionStorage.setItem(key,value.session);
 }
 if(path.endsWith('/logout')||response.status===401&&!path.endsWith('/login'))sessionStorage.removeItem(key);
 return response;
}