const STORAGE_KEY = "libradesk_books_v1";
const LOANS_KEY = "libradesk_loans_v1";

const starterBooks = [
  {id:"BK-1001",title:"The Alchemist",author:"Paulo Coelho",category:"Fiction",isbn:"9780061122415"},
  {id:"BK-1002",title:"A Brief History of Time",author:"Stephen Hawking",category:"Science",isbn:"9780553380163"},
  {id:"BK-1003",title:"Clean Code",author:"Robert C. Martin",category:"Technology",isbn:"9780132350884"},
  {id:"BK-1004",title:"Wings of Fire",author:"A. P. J. Abdul Kalam",category:"Biography",isbn:"9788173711466"},
  {id:"BK-1005",title:"The Discovery of India",author:"Jawaharlal Nehru",category:"History",isbn:"9780143031031"},
  {id:"BK-1006",title:"The Guide",author:"R. K. Narayan",category:"Literature",isbn:"9788185986005"}
];

let books = readStorage(STORAGE_KEY, starterBooks);
let loans = readStorage(LOANS_KEY, [
  {id:"LN-2001",bookId:"BK-1002",reader:"Aarav Sharma",issued:dateOffset(-5),due:dateOffset(4),returned:false},
  {id:"LN-2002",bookId:"BK-1004",reader:"Diya Patel",issued:dateOffset(-12),due:dateOffset(-2),returned:false}
]);

function readStorage(key, fallback) {
  try { const saved = localStorage.getItem(key); return saved ? JSON.parse(saved) : fallback; }
  catch { return fallback; }
}
function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
  localStorage.setItem(LOANS_KEY, JSON.stringify(loans));
}
function dateOffset(days) {
  const d = new Date(); d.setDate(d.getDate()+days);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function formatDate(value) {
  if (!value) return "—";
  return new Date(value+"T00:00:00").toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
}
function activeLoan(bookId) { return loans.find(l => l.bookId===bookId && !l.returned); }
function bookStatus(book) { return activeLoan(book.id) ? "Issued" : "Available"; }
function isOverdue(loan) { return !loan.returned && loan.due < dateOffset(0); }
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function initials(title) { return (title.trim()[0] || "B").toUpperCase(); }
function toast(message) {
  const el=document.getElementById("toast"); el.textContent=message; el.classList.add("show");
  clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove("show"),2500);
}
function render() {
  saveData(); renderDashboard(); renderBooks(); renderLoans(); populateIssueOptions(); populateCategories();
}
function renderDashboard() {
  const active=loans.filter(l=>!l.returned);
  document.getElementById("totalBooks").textContent=books.length;
  document.getElementById("availableBooks").textContent=books.filter(b=>!activeLoan(b.id)).length;
  document.getElementById("issuedBooks").textContent=active.length;
  document.getElementById("overdueBooks").textContent=active.filter(isOverdue).length;
  const body=document.getElementById("recentBooksBody");
  const recent=[...books].slice(-5).reverse();
  body.innerHTML=recent.length ? recent.map(book=>`<tr>
    <td><div class="book-cell"><span class="book-cover">${initials(book.title)}</span><span><strong>${escapeHTML(book.title)}</strong><small>${escapeHTML(book.author)}</small></span></div></td>
    <td>${escapeHTML(book.category)}</td><td><span class="status ${bookStatus(book).toLowerCase()}">${bookStatus(book)}</span></td></tr>`).join("") : emptyRow(3,"No books yet","Add your first book to get started.");
}
function renderBooks() {
  const query=(document.getElementById("bookSearch")?.value||"").toLowerCase();
  const category=document.getElementById("categoryFilter")?.value||"";
  const status=document.getElementById("statusFilter")?.value||"";
  const filtered=books.filter(b=>(`${b.title} ${b.author} ${b.category} ${b.id}`.toLowerCase().includes(query))&&(!category||b.category===category)&&(!status||bookStatus(b)===status));
  document.getElementById("booksTableBody").innerHTML=filtered.length ? filtered.map(b=>`<tr>
    <td><div class="book-cell"><span class="book-cover">${initials(b.title)}</span><span><strong>${escapeHTML(b.title)}</strong><small>${escapeHTML(b.author)}</small></span></div></td>
    <td>${escapeHTML(b.id)}</td><td>${escapeHTML(b.category)}</td>
    <td><span class="status ${bookStatus(b).toLowerCase()}">${bookStatus(b)}</span></td>
    <td><button class="action-btn" data-edit="${b.id}">Edit</button><button class="action-btn danger" data-delete="${b.id}">Delete</button></td></tr>`).join("") : emptyRow(5,"No matching books","Try changing your search or filters.");
  document.getElementById("bookCountText").textContent=`Showing ${filtered.length} of ${books.length} books`;
}
function renderLoans() {
  const query=(document.getElementById("loanSearch")?.value||"").toLowerCase();
  const active=loans.filter(l=>!l.returned).filter(l=>{
    const b=books.find(x=>x.id===l.bookId);
    return `${l.reader} ${b?.title||""}`.toLowerCase().includes(query);
  }).sort((a,b)=>a.due.localeCompare(b.due));
  document.getElementById("loansTableBody").innerHTML=active.length ? active.map(l=>{
    const b=books.find(x=>x.id===l.bookId); const overdue=isOverdue(l);
    return `<tr><td><div class="book-cell"><span class="book-cover">${initials(b?.title||"B")}</span><span><strong>${escapeHTML(b?.title||"Book removed")}</strong><small>${escapeHTML(l.bookId)}</small></span></div></td>
    <td>${escapeHTML(l.reader)}</td><td>${formatDate(l.issued)}</td><td>${formatDate(l.due)}</td>
    <td><span class="status ${overdue?"overdue":"issued"}">${overdue?"Overdue":"Issued"}</span></td>
    <td><button class="action-btn" data-return="${l.id}">Return</button></td></tr>`;
  }).join("") : emptyRow(6,"No active loans","Issued books will appear here.");
  document.getElementById("loanCountText").textContent=`${active.length} active loan${active.length===1?"":"s"}`;
}
function emptyRow(cols,title,desc){return `<tr><td colspan="${cols}" class="empty-state"><strong>${title}</strong>${desc}</td></tr>`;}
function populateCategories(){
  const select=document.getElementById("categoryFilter"); const current=select.value;
  const cats=[...new Set(books.map(b=>b.category))].sort();
  select.innerHTML='<option value="">All categories</option>'+cats.map(c=>`<option>${escapeHTML(c)}</option>`).join("");
  select.value=cats.includes(current)?current:"";
}
function populateIssueOptions(){
  const select=document.getElementById("issueBookSelect");
  const available=books.filter(b=>!activeLoan(b.id));
  select.innerHTML=available.length?available.map(b=>`<option value="${b.id}">${escapeHTML(b.title)} — ${escapeHTML(b.author)}</option>`).join(""):'<option value="">No available books</option>';
  document.getElementById("issueBookButton").disabled=available.length===0;
  document.getElementById("quickIssue").disabled=available.length===0;
}
function showView(view){
  document.querySelectorAll(".view").forEach(v=>v.classList.remove("active-view"));
  document.getElementById(`${view}View`).classList.add("active-view");
  document.querySelectorAll(".nav-item").forEach(n=>n.classList.toggle("active",n.dataset.view===view));
  document.getElementById("breadcrumbCurrent").textContent=({dashboard:"Dashboard",books:"Book collection",loans:"Issued books"})[view];
  document.getElementById("sidebar").classList.remove("open");
}
function openModal(id){document.getElementById(id).classList.add("open");}
function closeModal(id){document.getElementById(id).classList.remove("open");}
function resetBookForm(){
  document.getElementById("bookForm").reset(); document.getElementById("editBookId").value="";
  document.getElementById("bookModalTitle").textContent="Add a new book";
}
function openBookModal(book=null){
  resetBookForm();
  if(book){
    document.getElementById("editBookId").value=book.id;
    document.getElementById("bookTitle").value=book.title;
    document.getElementById("bookAuthor").value=book.author;
    document.getElementById("bookCategory").value=book.category;
    document.getElementById("bookIsbn").value=book.isbn||"";
    document.getElementById("bookModalTitle").textContent="Edit book details";
  }
  openModal("bookModal");
}
function openIssueModal(){
  populateIssueOptions();
  if(!books.some(b=>!activeLoan(b.id))){toast("Add or return a book before issuing.");return;}
  document.getElementById("issueForm").reset();
  document.getElementById("issueDate").value=dateOffset(0);
  document.getElementById("dueDate").value=dateOffset(14);
  openModal("issueModal");
}

document.querySelectorAll(".nav-item").forEach(btn=>btn.addEventListener("click",()=>showView(btn.dataset.view)));
document.querySelectorAll("[data-goto]").forEach(btn=>btn.addEventListener("click",()=>showView(btn.dataset.goto)));
document.getElementById("addBookTop").addEventListener("click",()=>openBookModal());
document.getElementById("addBookButton").addEventListener("click",()=>openBookModal());
document.getElementById("quickAdd").addEventListener("click",()=>openBookModal());
document.getElementById("quickIssue").addEventListener("click",openIssueModal);
document.getElementById("issueBookButton").addEventListener("click",openIssueModal);
document.getElementById("mobileMenu").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));
document.querySelectorAll("[data-close]").forEach(btn=>btn.addEventListener("click",()=>closeModal(btn.dataset.close)));
document.querySelectorAll(".modal-backdrop").forEach(backdrop=>backdrop.addEventListener("click",e=>{if(e.target===backdrop)closeModal(backdrop.id);}));

document.getElementById("bookForm").addEventListener("submit",e=>{
  e.preventDefault();
  const editId=document.getElementById("editBookId").value;
  const data={
    title:document.getElementById("bookTitle").value.trim(),
    author:document.getElementById("bookAuthor").value.trim(),
    category:document.getElementById("bookCategory").value,
    isbn:document.getElementById("bookIsbn").value.trim()
  };
  if(!data.title||!data.author||!data.category){toast("Please complete the required fields.");return;}
  if(editId){books=books.map(b=>b.id===editId?{...b,...data}:b);toast("Book details updated.");}
  else {const next=1001+Math.max(0,...books.map(b=>Number(b.id.slice(3))||1000))-1000;books.push({id:`BK-${next+1}`,...data});toast("New book added to the collection.");}
  closeModal("bookModal");render();
});
document.getElementById("issueForm").addEventListener("submit",e=>{
  e.preventDefault();
  const bookId=document.getElementById("issueBookSelect").value;
  const reader=document.getElementById("readerName").value.trim();
  const issued=document.getElementById("issueDate").value;
  const due=document.getElementById("dueDate").value;
  if(!bookId||!reader||!issued||!due){toast("Please complete all issue details.");return;}
  if(due<issued){toast("Due date cannot be before issue date.");return;}
  if(activeLoan(bookId)){toast("This book is already issued.");return;}
  loans.push({id:`LN-${Date.now()}`,bookId,reader,issued,due,returned:false});
  closeModal("issueModal");render();toast("Book issued successfully.");
});
document.getElementById("booksTableBody").addEventListener("click",e=>{
  const edit=e.target.closest("[data-edit]"); const del=e.target.closest("[data-delete]");
  if(edit){const book=books.find(b=>b.id===edit.dataset.edit);if(book)openBookModal(book);}
  if(del){
    const id=del.dataset.delete;
    if(activeLoan(id)){toast("Return this book before deleting it.");return;}
    if(confirm("Delete this book from the collection?")){books=books.filter(b=>b.id!==id);render();toast("Book deleted.");}
  }
});
document.getElementById("loansTableBody").addEventListener("click",e=>{
  const btn=e.target.closest("[data-return]");if(!btn)return;
  const loan=loans.find(l=>l.id===btn.dataset.return);if(!loan)return;
  loan.returned=true;loan.returnedOn=dateOffset(0);render();toast("Book returned and marked available.");
});
["bookSearch","categoryFilter","statusFilter"].forEach(id=>document.getElementById(id).addEventListener(id==="bookSearch"?"input":"change",renderBooks));
document.getElementById("loanSearch").addEventListener("input",renderLoans);
document.getElementById("todayLabel").textContent=new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
render();
