// Vista local de desarrollo. Solo archivos públicos de esta app, solo en este PC.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {execFile}=require('node:child_process');
const port=48932,host='127.0.0.1',url='http://'+host+':'+port+'/index.html';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml','.m4a':'audio/mp4'};
const valid=/^(?:index\.html|studio\.html|tests\.html|manifest\.webmanifest|(?:guitarra|canciones|repertorio|piezas|motor|hoja|folclore|manos|sw|ensayo|tutorial|biblioteca|ruta|ukelele|pua|diapason|criterios)\.js|(?:estudio|folclore|manos|ensayo|tutorial|ukelele|pua)\.css|icons\/[\w-]+\.(?:png|svg)|sonidos\/(?:indice\.js|[\w/-]+\.m4a))$/;
const server=http.createServer((req,res)=>{
 const file=req.url.split('?')[0].slice(1)||'index.html';
 if(!valid.test(file)||!['GET','HEAD'].includes(req.method)||req.headers.host!==host+':'+port){res.writeHead(404);res.end();return}
 const p=path.join(__dirname,file);
 fs.stat(p,(err,stat)=>{
   if(err||!stat.isFile()){res.writeHead(404);res.end();return}
   res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Content-Length':stat.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
   if(req.method==='HEAD')return res.end();
   fs.createReadStream(p).on('error',()=>res.destroy()).pipe(res)
 })
});
function open(){
 console.log('Púa · '+url);
 if(process.platform==='win32'&&!process.argv.includes('--test'))
   execFile('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true},()=>{});
}
server.on('error',e=>{
 if(e.code!=='EADDRINUSE')throw e;
 http.get(url,res=>{let text='';res.setEncoding('utf8');res.on('data',s=>text+=s);res.on('end',()=>{
   if(text.includes('<title>Púa</title>'))open();
   else console.error('El puerto local está en uso por otra aplicación.')
 })}).on('error',()=>console.error('No se pudo abrir el servidor local.'))
});
server.listen(port,host,()=>{
 console.log('Deja esta ventana abierta al practicar. Ciérrala al terminar.');
 open()
});
