const CATEGORIES = [
  ["Android Cellphone","📱"],["Tablet","📟"],["Laptop","💻"],["Electric Fan","🌀"],
  ["Air Conditioner","❄️"],["Refrigerator","🧊"],["Washing Machine","🧺"],["Rice Cooker","🍚"],
  ["Electric Kettle","🫖"],["Water Dispenser","🚰"],["Water Heater","🚿"],["Power Supply / Adapter","🔌"],
  ["Speaker","🔊"],["Motorcycle","🏍️"],["Flashlight","🔦"],["Television","📺"],["Radio","📻"]
];
const DB_NAME="professional-repair-center", PHOTO_STORE="photos", TOPIC_STORE="topics";
let db, currentCategory=null, currentView="home", favorites=new Set(), recent=[];
let editingTopicId=null;
const $=s=>document.querySelector(s);

function requestResult(request){
  return new Promise((resolve,reject)=>{
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
function openDB(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB_NAME,2);
    req.onupgradeneeded=()=>{
      const d=req.result;
      if(!d.objectStoreNames.contains(PHOTO_STORE))
        d.createObjectStore(PHOTO_STORE,{keyPath:"id",autoIncrement:true});
      if(!d.objectStoreNames.contains(TOPIC_STORE))
        d.createObjectStore(TOPIC_STORE,{keyPath:"id",autoIncrement:true});
    };
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
function store(name,mode="readonly"){return db.transaction(name,mode).objectStore(name)}
function getAll(name){return requestResult(store(name).getAll())}
function addRecord(name,record){return requestResult(store(name,"readwrite").add(record))}
function putRecord(name,record){return requestResult(store(name,"readwrite").put(record))}
function deleteRecord(name,id){return requestResult(store(name,"readwrite").delete(id))}
function getPhotosForTopic(topicId){return getAll(PHOTO_STORE).then(rows=>rows.filter(p=>p.topicId===topicId))}
function showToast(message){
  const t=$("#toast");t.textContent=message;t.classList.add("show");
  setTimeout(()=>t.classList.remove("show"),2600);
}
function renderCards(filter=""){
  const grid=$("#categoryGrid");grid.innerHTML="";
  const list=CATEGORIES.filter(([name])=>name.toLowerCase().includes(filter.toLowerCase()));
  list.forEach(([name,emoji])=>{
    const card=document.createElement("button");card.className="category-card";
    card.innerHTML=`<span class="card-art">${emoji}</span><span class="card-bottom"><span class="card-name"></span><span class="arrow">➜</span></span>`;
    card.querySelector(".card-name").textContent=name;
    card.addEventListener("click",()=>openCategory(name));grid.append(card);
  });
  if(!list.length)grid.innerHTML='<p class="empty-state">No matching appliance found.</p>';
}
function setView(view){
  currentView=view;
  $("#homeView").classList.toggle("hidden",view!=="home"&&view!=="categories");
  $("#detailView").classList.add("hidden");
  $("#simpleView").classList.toggle("hidden",!["about","contact","settings","help","favorites","recent"].includes(view));
  document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  document.querySelectorAll(".side-link").forEach(b=>b.classList.toggle("selected",b.dataset.view===view));
  if(view==="favorites"||view==="recent"){
    const names=view==="favorites"?[...favorites]:recent;
    $("#simpleText").textContent=names.length?names.join(" • "):"Wala pay sulod ani nga listahan.";
    $("#simpleTitle").textContent=view==="favorites"?"Favorites":"Recently Opened";
  }else{
    const content={
      about:"A local appliance and device repair information organizer. Store your own repair topics, notes, and photos by category.",
      contact:"Add your preferred contact information here after the first design review.",
      settings:"Your topics, photos, and notes are stored locally in this browser using IndexedDB. Keep backups of important files.",
      help:"Choose an appliance folder, press Add Topic, then enter a title, photos, and detailed description. Every topic is saved separately."
    };
    $("#simpleTitle").textContent=view[0].toUpperCase()+view.slice(1);
    $("#simpleText").textContent=content[view]||"";
  }
}
async function migrateLegacyContent(){
  const topics=await getAll(TOPIC_STORE);
  if(topics.length)return;
  const oldPhotos=await getAll(PHOTO_STORE);
  for(const [category] of CATEGORIES){
    const description=localStorage.getItem("desc:"+category)||"";
    const photos=oldPhotos.filter(p=>p.category===category);
    if(description.trim()||photos.length){
      const topicId=await addRecord(TOPIC_STORE,{
        category,title:"Previously Saved Notes",description,createdAt:Date.now(),updatedAt:Date.now()
      });
      for(const photo of photos){
        photo.topicId=topicId;
        await putRecord(PHOTO_STORE,photo);
      }
    }
  }
}
async function openCategory(name){
  currentCategory=name;recent=[name,...recent.filter(x=>x!==name)].slice(0,10);
  $("#homeView").classList.add("hidden");$("#simpleView").classList.add("hidden");
  $("#detailView").classList.remove("hidden");$("#detailTitle").textContent=name;
  $("#favoriteButton").textContent=favorites.has(name)?"♥ Remove from Favorites":"♡ Add to Favorites";
  closeTopicForm();await renderTopics();window.scrollTo({top:0,behavior:"smooth"});
}
async function renderTopics(){
  const topics=(await getAll(TOPIC_STORE)).filter(t=>t.category===currentCategory)
    .sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));
  $("#topicCount").textContent=`${topics.length} topic${topics.length===1?"":"s"}`;
  const list=$("#topicsList");list.innerHTML="";
  if(!topics.length){
    list.innerHTML='<div class="empty-state">No topics yet. Press “＋ Add Topic” to create your first independent topic.</div>';
    return;
  }
  for(const topic of topics){
    const card=document.createElement("article");card.className="topic-card";
    const head=document.createElement("div");head.className="topic-card-heading";
    const title=document.createElement("h2");title.textContent=topic.title;
    const actions=document.createElement("div");actions.className="topic-actions";
    const edit=document.createElement("button");edit.type="button";edit.className="secondary-button";edit.textContent="Edit";
    edit.addEventListener("click",()=>openTopicForm(topic));
    const remove=document.createElement("button");remove.type="button";remove.className="topic-delete";remove.textContent="Delete";
    remove.addEventListener("click",async()=>{
      if(!confirm(`Delete topic “${topic.title}” and its photos?`))return;
      const photos=await getPhotosForTopic(topic.id);
      for(const photo of photos)await deleteRecord(PHOTO_STORE,photo.id);
      await deleteRecord(TOPIC_STORE,topic.id);await renderTopics();showToast("Topic deleted");
    });
    actions.append(edit,remove);head.append(title,actions);card.append(head);
    const desc=document.createElement("p");desc.className="topic-description";
    desc.textContent=topic.description||"No description added.";card.append(desc);
    const photos=await getPhotosForTopic(topic.id);
    const photoHeading=document.createElement("h3");photoHeading.className="topic-photo-heading";
    photoHeading.textContent=`Photos (${photos.length})`;card.append(photoHeading);
    if(photos.length){
      const grid=document.createElement("div");grid.className="photo-grid";
      photos.forEach(photo=>{
        const photoCard=document.createElement("div");photoCard.className="photo-card";
        const img=document.createElement("img");img.src=URL.createObjectURL(photo.blob);img.alt=photo.name;
        const name=document.createElement("div");name.className="photo-name";name.textContent=photo.name;
        const del=document.createElement("button");del.type="button";del.textContent="Delete photo";
        del.addEventListener("click",async()=>{
          if(confirm("Delete this photo?")){await deleteRecord(PHOTO_STORE,photo.id);await renderTopics();}
        });
        photoCard.append(img,name,del);grid.append(photoCard);
      });
      card.append(grid);
    }else{
      const empty=document.createElement("p");empty.className="muted";empty.textContent="No photos in this topic.";card.append(empty);
    }
    list.append(card);
  }
}
function openTopicForm(topic=null){
  editingTopicId=topic?topic.id:null;
  $("#topicFormHeading").textContent=topic?"Edit Topic":"Add New Topic";
  $("#topicTitleInput").value=topic?.title||"";
  $("#topicDescriptionInput").value=topic?.description||"";
  $("#topicPhotoInput").value="";
  $("#topicForm").classList.remove("hidden");
  $("#topicTitleInput").focus();
  $("#topicForm").scrollIntoView({behavior:"smooth",block:"nearest"});
}
function closeTopicForm(){
  editingTopicId=null;$("#topicForm").reset();$("#topicForm").classList.add("hidden");
}
async function saveTopic(event){
  event.preventDefault();
  const title=$("#topicTitleInput").value.trim();
  if(!title){$("#topicTitleInput").focus();return;}
  const description=$("#topicDescriptionInput").value;
  const files=[...$("#topicPhotoInput").files].filter(f=>f.type.startsWith("image/"));
  let topicId=editingTopicId;
  if(topicId!==null){
    const all=await getAll(TOPIC_STORE),topic=all.find(t=>t.id===topicId);
    if(!topic)return;
    await putRecord(TOPIC_STORE,{...topic,title,description,updatedAt:Date.now()});
  }else{
    topicId=await addRecord(TOPIC_STORE,{category:currentCategory,title,description,createdAt:Date.now(),updatedAt:Date.now()});
  }
  for(const file of files){
    await addRecord(PHOTO_STORE,{topicId,name:file.name,blob:file,createdAt:Date.now()});
  }
  closeTopicForm();await renderTopics();showToast("Topic saved");
}
$("#searchForm").addEventListener("submit",e=>{e.preventDefault();renderCards($("#searchInput").value);setView("categories")});
$("#searchInput").addEventListener("input",e=>renderCards(e.target.value));
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
$("#backButton").addEventListener("click",()=>{setView("categories");renderCards()});
$("#simpleBack").addEventListener("click",()=>setView("home"));
$("#addTopicButton").addEventListener("click",()=>openTopicForm());
$("#cancelTopicButton").addEventListener("click",closeTopicForm);
$("#topicForm").addEventListener("submit",saveTopic);
$("#favoriteButton").addEventListener("click",()=>{
  if(favorites.has(currentCategory))favorites.delete(currentCategory);else favorites.add(currentCategory);
  localStorage.setItem("favorites",JSON.stringify([...favorites]));
  $("#favoriteButton").textContent=favorites.has(currentCategory)?"♥ Remove from Favorites":"♡ Add to Favorites";
});
$("#themeToggle").addEventListener("click",()=>document.body.classList.toggle("light"));
$("#accountButton").addEventListener("click",()=>showToast("Local demo: account/login can be designed later."));
(async()=>{
  try{
    db=await openDB();favorites=new Set(JSON.parse(localStorage.getItem("favorites")||"[]"));
    await migrateLegacyContent();renderCards();
  }catch(err){console.error(err);showToast("Browser storage could not be opened. Please use a modern browser.");}
})();
