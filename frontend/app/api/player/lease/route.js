import { backendUrl,errorResponse,headersFor,validOrigin } from '@/lib/player-server';
export async function POST(request){
 if(!validOrigin(request))return errorResponse('Nguồn yêu cầu không hợp lệ.',403);
 const body=await request.json().catch(()=>null);
 if(!body||!['heartbeat','release'].includes(body.action)||!/^[a-f0-9-]{36}$/i.test(body.playback_id||''))return errorResponse('Phiên phát không hợp lệ.',400);
 try{
  const headers=headersFor(request);headers.set('Content-Type','application/json');
  const response=await fetch(`${backendUrl}/api/v1/play-sessions/${body.action}`,{method:'POST',headers,
   body:JSON.stringify({playback_id:body.playback_id}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  return Response.json(await response.json(),{status:response.status,headers:{'Cache-Control':'no-store'}});
 }catch{return errorResponse('Không thể kiểm tra phiên phát.');}
}
