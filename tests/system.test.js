const test = require('node:test');
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {randomBytes} = require('node:crypto');
const {MongoMemoryServer} = require('mongodb-memory-server-core');
const path = require('node:path');

test('School workflow on an isolated MongoDB instance', {timeout:1800000}, async t => {
  const mongo = await MongoMemoryServer.create({
    binary:{version:'7.0.28'},
    instance:{args:process.platform === 'win32'?[]:['--nounixsocket']}
  });
  t.after(async () => mongo.stop());
  const password = randomBytes(16).toString('hex');
  const port = 20000 + Math.floor(Math.random()*18000);
  const fs = require('node:fs/promises');
  const uploadDir = await fs.mkdtemp(path.join(require('node:os').tmpdir(),'bubbly-uploads-'));
  t.after(()=>fs.rm(uploadDir,{recursive:true,force:true}));
  const server = spawn(process.execPath,[path.resolve(__dirname,'../backend/src/server.js'),'--production'],{
    env:{...process.env,UPLOAD_DIR:uploadDir,PORT:String(port), MONGODB_URI:mongo.getUri('test_school'),
      LOCAL_DEMO:'true',JWT_SECRET:randomBytes(32).toString('hex'),ADMIN_EMAIL:'admin@example.test',ADMIN_PASSWORD:password},
    stdio:['ignore','pipe','inherit']
  });
  t.after(async () => {
    if(server.exitCode===null && server.signalCode===null){
      const exited=once(server,'exit');
      server.kill();
      await exited;
    }
  });
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Server startup timeout')),20000);
    server.stdout.on('data',chunk=>{
      if(chunk.toString().includes('Server is running on port')){clearTimeout(timer);resolve()}
    });
    server.once('exit',()=>{clearTimeout(timer);reject(Error('Server stopped'))});
  });
  const base='http://127.0.0.1:'+port;
  async function api(route,token,body,expected=200) {
    const headers={'Content-Type':'application/json'};
    if(token) headers.Authorization='Bearer '+token;
    const r=await fetch(base+'/api/'+route,{headers,method:body?'POST':'GET',body:body ? JSON.stringify(body) : undefined});
    const result=await r.json();
    assert.equal(r.status,expected,route+' '+(result.message||''));
    return result;
  }
  assert.match(await (await fetch(base)).text(),/login.html/);
  await api('health');
  await api('missing',null,null,404);
  await api('admin/users',null,null,401);
  await api('media',null,null,401);
  const login=async identifier=>(await api('auth/login',null,{identifier,password})).data.token;
  const admin=await login('admin@example.test');
  assert.equal((await api('auth/recovery')).demoEnabled,false);
  await api('auth/forgot-password',null,{identifier:'admin@example.test'},403);
  await api('auth/verify-reset-token',null,{token:'invalid'},403);
  await api('auth/reset-password',null,{token:'invalid',newPassword:'test'},403);
  await api('auth/verify',admin);
  await api('auth/verify','invalid-token',null,401);
  await api('auth/login',null,{identifier:'admin@example.test',password:[]},400);
  for (const query of ['?page=0','?limit=101','?limit=-1','?page=1abc','?limit=1&limit=2']) {
    await api('user/all'+query,admin,null,400);
  }
  const listed=(await api('user/all?page=1&limit=1',admin)).data.users;
  assert.equal(listed.length,1);
  assert.ok(!('password' in listed[0]) && !('passwordResetToken' in listed[0]));
  const worker=await fetch(base+'/sw.js');
  assert.equal(worker.status,200);
  assert.match(worker.headers.get('cache-control'),/no-store/);
  assert.match(await worker.text(),/registration.unregister/);
  await api('admin/users',admin,{firstName:'Demo',lastName:'Teacher',role:'teacher',indexNo:'TT1999',password:'x'.repeat(73)},400);
  const create=(role,indexNo)=>api('admin/users',admin,{
    firstName:'Demo',lastName:role,role,indexNo,password,profile:role==='student'?{classId:'CLL101',gender:'male'}:{}
  },201);
  await create('teacher','TT1001');
  const cls=(await api('classes',admin,{classId:'CLL101',name:'Orchid',teacher:'Demo teacher',teacherIndexNo:'TT1001'},201)).class;
  const pupil=(await create('student','STU1001')).data.user;
  const teacher=await login('TT1001'),student=await login('STU1001');
  assert.equal(pupil.profile.class,'Orchid');
  const totals=(await api('admin/students/stats',admin)).data;
  assert.equal(totals.totalStudents,1);
  assert.equal(totals.totalBoys,1);
  assert.equal(totals.recentRegistrations.teachers,1);
  await api('events',student,{},403);
  await api('events',teacher,{type:'sports',name:'Play day',date:'2030-02-01',time:'10:00'},201);
  await api('meals',admin,{mealData:{monday:{lunch:['Rice']}}});
  await api('meals',student);
  await api('attendance/save-multiple?classId='+cls._id,teacher,{classId:pupil._id},403);
  await api('admin/users',student,null,403);
  await api('meals',student,{},403);
  await api('student/profile',student);
  assert.equal((await api('teacher/profile',teacher)).data.classMongoId,cls._id);
  await api('lesson-plans',teacher,{title:'Shapes',subject:'drawing',day:'monday',session:'morning',weekOf:'2026-12-28'},201);
  assert.equal((await api('lesson-plans/week?weekOf=2026-12-28',teacher)).data.monday.morning[0].title,'Shapes');
  const pdf={filename:'sample.pdf',data:Buffer.from('%PDF-1.4\n%%EOF').toString('base64')};
  const lesson=(await api('lms/lessons',teacher,{title:'Practice',classId:cls._id,pdf},201)).data;
  assert.equal((await api('lms/lessons',student)).data[0]._id,lesson._id);
  const submission=(await api('lms/submissions',student,{lessonId:lesson._id,pdf},201)).data;
  await api('lms/submissions/'+submission._id+'/grade',teacher,{grade:82});
  assert.equal((await api('lms/my-grades',student)).data[0].grade,82);
  await api('attendance/mark',student,{studentId:pupil._id,status:'present'});
  const stats=(await api('student/dashboard',student)).data.stats;
  assert.equal(stats.attendanceRate,100);
  assert.equal(stats.averageGrade,82);
  await api('attendance/save-multiple',teacher,{classId:cls._id,date:'2026-01-12',attendances:[{studentId:pupil._id,status:'present'}]});
  const roster=await api('attendance/class/'+cls._id+'?date=2026-01-12',teacher);
  assert.equal(roster[0].status,'present');
  const bulk=await api('attendance/mark-all-present',teacher,{classId:cls._id,date:'2026-01-12'});
  assert.equal(bulk.updated,1);
  await api('attendance/save-multiple',teacher,{classId:cls._id,attendances:[{studentId:pupil._id,status:'invalid'}]},400);
  assert.equal(stats.pendingAssignments,0);
  assert.equal((await api('teacher/dashboard',teacher)).data.stats.activeAssignments,1);
  const teacherRoom=(await api('chat/class-rooms',teacher)).data[0];
  assert.ok(teacherRoom);
  assert.equal((await api('chat/class-rooms',student)).data[0]._id,teacherRoom._id);
  await api('chat/rooms/'+teacherRoom._id+'/messages',student,{content:'Hello class'});
  assert.equal((await api('chat/rooms/'+teacherRoom._id+'/messages',teacher)).data[0].content,'Hello class');
  await api('chat/rooms/'+teacherRoom._id+'/messages',admin,null,403);
  const fee=(await api('finance/initialize',admin,{classId:cls._id,month:'2026-12',year:2026,feePerStudent:1000},201)).data[0];
  await api('finance/mark-payment',admin,{financeId:fee._id,paidAmount:-1},400);
  await api('finance/mark-payment',admin,{financeId:fee._id,paidAmount:400});
  const summary=(await api('finance/summary?classId='+cls._id+'&month=2026-12&year=2026',admin)).data;
  assert.equal(summary.totalPending,600);
  assert.equal(summary.annualRevenue,400);
  assert.equal((await api('finance/summary?classId='+cls._id+'&year=2026',admin)).data.totalPaid,400);
  assert.equal(summary.unpaidStudents,0);
  assert.equal((await api('finance/mine',student)).data[0].paidAmount,400);
  await api('finance/records?classId='+cls._id,student,null,403);
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
  const files=[{filename:'demo.png',url:'data:image/png;base64,'+png.toString('base64'),mimeType:'image/png'}];
  await api('media',student,{title:'Demo',files},403);
  await api('media',admin,{title:'Invalid',files:[{url:'javascript:alert(1)'}]},400);
  const media=(await api('media',admin,{title:'Demo',files:[...files,{...files[0],folderPath:'constructor'}]},201)).data;
  assert.equal((await api('media/'+media._id,teacher)).data.title,'Demo');
  assert.ok((await api('media',student)).data.some(x=>x._id===media._id));
  assert.equal((await api('media?view=preview',admin)).data[0].files.length,1);
  const grouped=(await api('media?view=folders',student)).data[0];
  assert.equal(grouped.files,undefined);
  assert.equal(grouped.folders.constructor[0].url,files[0].url);
  if (process.env.BROWSER_TEST) await require('./browser')({base,password,roomId:teacherRoom._id});
  await create('teacher','TT1002');
  const otherClass=(await api('classes',admin,{classId:'CLL102',name:'Rose',teacher:'Demo teacher',teacherIndexNo:'TT1002'},201)).class;
  const other=await login('TT1002');
  await api('attendance/save-multiple',other,{classId:otherClass._id,attendances:[{studentId:pupil._id,status:'late'}]},403);
  const records=(await api('attendance/filter/records',teacher)).data;
  assert.ok(records.length);
  assert.equal((await api('attendance/filter/records',other)).count,0);
  assert.equal((await api('attendance/filter/summary',other)).data.overallStats.totalRecords,0);
  assert.deepEqual(await api('attendance/summary',other),[]);
  await api('attendance/confirm/'+records[0]._id,other,{},404);
  await api('attendance/confirm/'+records[0]._id,teacher,{status:'present'});
  const remove=(token,path='')=>fetch(base+'/api/media/'+media._id+path,{
    method:'DELETE',headers:{Authorization:'Bearer '+token}
  });
  const upload = (route,field,bytes) => {
    const form = new FormData();
    form.append(field,new Blob([bytes],{type:'image/png'}),'demo.html');
    return fetch(base+'/api/'+route,{method:'POST',headers:{Authorization:'Bearer '+admin},body:form});
  };
  assert.equal((await upload('admin/upload-profile-picture','profilePicture','invalid')).status,400);
  const profile=await upload('admin/upload-profile-picture','profilePicture',png);
  assert.match((await profile.json()).data.filename,/\.png$/);
  const added=await upload('media/'+media._id+'/files','files',png);
  assert.equal(added.status,200);
  const url=(await added.json()).data.files.at(-1).url;
  const download=()=>fetch(base+url,{headers:{Authorization:'Bearer '+student}});
  assert.equal((await fetch(base+url)).status,401);
  assert.deepEqual(Buffer.from(await (await download()).arrayBuffer()),png);
  assert.equal((await remove(student)).status,403);
  assert.equal((await remove(admin,'/files/0bad')).status,400);
  assert.equal((await remove(admin,'/files/0')).status,200);
  assert.equal((await remove(admin)).status,200);
  assert.equal((await download()).status,404);
  const update=await fetch(base+'/api/admin/users/'+pupil._id,{
    method:'PUT',headers:{Authorization:'Bearer '+admin,'Content-Type':'application/json'},
    body:JSON.stringify({profile:{classId:'CLL102'}})
  });
  assert.equal(update.status,200);
  const changed=(await update.json()).data.user;
  assert.equal(changed.profile.class,'Rose');
  assert.equal(changed.profile.gender,'male');
  await api('chat/class-rooms',teacher);
  await api('chat/rooms/'+teacherRoom._id+'/messages',student,null,403);
  const deactivate=await fetch(base+'/api/admin/students/'+pupil._id,{
    method:'DELETE',headers:{Authorization:'Bearer '+admin}
  });
  assert.equal(deactivate.status,200);
  await api('student/profile',student,null,401);
  await api('auth/verify',student,null,401);
  await api('media/'+media._id,admin,null,404);
});
