(()=>{"use strict";const MODNAME="term.bvi";
/*12/1/26
Let's do flexbox w/ 3 columns
*/
//Imports«
const util = LOTW.api.util;
const globals = LOTW.globals;
const{strNum, isArr, isStr, isBool, log, jlog, cwarn, cerr, isEOF, make}=util;
//»

LOTW.mods[MODNAME] = function(Term) {
//cwarn("Term.cellWid",Term.cellWid);
//Var«

const {//«
//	wrapLine,
//	onescape,
	topwin,
//	modequit,
//	quit_new_screen,
	h,
	renderDiv
} = Term;//»
this.comName = "bvi";
const bvi = this;
let bytes;
let num_bytes;
let app_cb;
let hold_screen_state;

let ALLOWED_EXTRA_SPACES = 15;
//let fmt_lines;
//let raw_lines;
let filename;

let lines, line_colors;
let line_select_mode;
let x=0,y=0,scroll_num=0;

let stat_message;
let stat_input_mode;
let stat_com_arr;
let num_stat_lines = 1;

let scroll_pattern_not_found;
let scroll_search_str;
let scroll_search_dir;
let scroll_fname;
let scroll_lines_checked;

const UPDOWN = {
UP_:1,
DOWN_:1,
PGUP_:1,
PGDOWN_:1,
HOME_:1,
END_:1
}
//»
/*
const render1 = ()=>{//«

//let mainflex = make('div');
//let numdiv,bindiv,txtdiv;

//renderDiv.innerHTML = "HELLO WORLD 12345";


let lines=[];
for (let i=0; i < Term.nRows; i++){
let noline = ['<span style="color: #6c97c4;">~</span>'];
lines.push(noline);
} 
let str = lines.join("<br>");
renderDiv.innerHTML = str;



};

//»
*/
renderDiv._h="100%";
renderDiv._ff="monospace";

let numDiv, binDiv, txtDiv;
const get_grid = ()=>{//«

//numDiv.textContent = "X\nX\nX\nX\nX\nX\nX\nX\nX";
let main = Term.Win.Main;
//log(main.clientHeight);


let usech = "X";
let str = usech;
let iter=0;
while(true){

numDiv.innerHTML = str;

if(numDiv.scrollHeight > main.clientHeight){
	let newarr = str.split("\n");
	newarr.pop();
	numDiv.innerHTML = newarr.join("\n");
//	wrapdiv._h = renderDiv.clientHeight;
	let num_rows = newarr.length;
cwarn("NUM_ROWS", num_rows);
	numDiv.innerHTML="";
	break;
}

str+="\n"+usech;
iter++;
if (iter > 200){
cerr("INF LOOP!!!");
break;
}

}



return;
/*
//return;
let cellwid = Term.cellWid;
//log("GET GRID");
let nr = numDiv.getBoundingClientRect();
//log(Math.floor(nr.width/cellwid));
let br = binDiv.getBoundingClientRect();
//log(Math.floor(br.width/cellwid));
let tr = txtDiv.getBoundingClientRect();
//log(Math.floor(tr.width/cellwid));
//log(tr);
*/

//let mr = Term.Win.Main.getBoundingClientRect();
//log(mr);

/*
let usech = "X";
while (true) {
	renderDiv.innerHTML = str;
	if (renderDiv.scrollHeight > mr.height) {
		let newarr = str.split("\n");
		newarr.pop();
		renderDiv.innerHTML = newarr.join("\n");
		wrapdiv._h = renderDiv.clientHeight;
		this.nRows = newarr.length;
		break;
	}
	str+="\n"+usech;
	iter++;
	if (iter > 1000) {
log(wrapdiv);
		return cwarn("INFINITE LOOP ALERT DOING HEIGHT: " + renderDiv.scrollHeight + " > " + this.h);
	}
}

*/

};/* » */
const render = ()=>{
//log("RENDER");
};
this.render = render;

const make_html = ()=> {//«
renderDiv.innerHTML="";

/*«
// 1. Reset default body margins to ensure an exact full-page fit
//document.body.style.margin = '0';

// 2. Create and style the flex container
const container = document.createElement('div');

Object.assign(container.style, {
  display: 'flex',
  height: '100vh', // Matches the full viewport height
  width: '100vw',  // Matches the full viewport width
});
// 3. Create 3 equal-width columns
const colors = ['#200', '#020', '#002'];

for (let i = 0; i < 3; i++) {
  const column = document.createElement('div');
  column.textContent = `Column ${i + 1}`;
  
  Object.assign(column.style, {
    flex: '1',                  // Distributes available width equally
    height: '100%',             // Ensures the column fills the container height
    backgroundColor: colors[i], // Optional visual distinction
    padding: '20px',
    boxSizing: 'border-box',    // Keeps padding from expanding the box size
    overflowY: 'auto',          // Allows individual column scrolling if content overflows
  });

  container.appendChild(column);
}
renderDiv.appendChild(container);
// 4. Add the layout to the page
»*/

// 2. Create and style the flex container
let container = make('div');
log(container);
Object.assign(container.style, {
  display: 'flex',
  height: '100%', // Matches the full viewport height
  width: '100%',  // Matches the full viewport width
});

const columnConfigs = [
  { label: '123456789', width: '150px', bg: '#200' },
  { label: '12345678901234567890123456789012345678901234567890123456', width: null, bg: '#020' }, // null = auto-fill
  { label: '1234567890123456789', width: '300px', bg: '#002' },
];
let iter=0;
columnConfigs.forEach((config) => {//«
	let column = document.createElement('div');
//	column.textContent = config.label;
	if (iter==0) numDiv=column;
	else if (iter==1) binDiv=column;
	else txtDiv = column;
	iter++;
	Object.assign(column.style, {
		// If a width is defined, lock it; otherwise, grow to fill remaining space
		flex: config.width ? `0 0 ${config.width}` : '1',
		minWidth: config.width ? 'auto' : '0', // Prevents wide content from breaking layout
		height: '100%',
		backgroundColor: config.bg,
		//  padding: '20px',
		boxSizing: 'border-box',
		overflowY: 'auto',
	});
	 container.appendChild(column);
});//»
//numDiv.textContent = "1\n23456789";
//binDiv.textContent = "123456789";
//txtDiv.textContent = "123456789";
renderDiv.appendChild(container);

//log(container);
//log("NUM",numDiv);
//log("BIN", binDiv);
//log("TXT", txtDiv);

};//»
//Funcs«

const okint = val=>{//«
    if (typeof val == "number") return true;
    if (typeof val == "string") {
        return (val.match(/^0x[0-9a-fA-F]+$/)||val.match(/^0o[0-7]+$/)||val.match(/^[0-9]+$/));
    }
    return false;
};//»        
const quit=(if_reload)=>{//«
	delete Term.actor;
	app_cb(!if_reload);
	Term.render();
};//»
const do_scroll_search=(if_start)=>{//«
	var strlen = scroll_search_str.length;
	if (scroll_search_dir==":"){//«
		let num = strNum(scroll_search_str);
		if (!okint(num)) {
			quit();
			return;
		}
		else {
			if (edit_mode && if_edfold){
				if (num==0) num=1;
				let add_lines = 0;
				let good_num;
				let tonum = num-1;
				if (tonum >= real_edit_line(lines.length-1)){
					scroll_num = lines.length-1;
					x=0;
					y=0;
				}
				else {
					y=0;
					for (let i=0; i < lines.length-1; i++){
						let ln1 = real_edit_line(i);
						let fold = fold_lines[ln1];
						if (ln1===tonum){
							scroll_num = ln1 - add_lines;
							y = 0
							x = 0;
							if (fold) foldtoggle();
							break;
						}
						if (fold) {
							let ln2 = real_edit_line(i+1);
							if (tonum > ln1 && tonum < ln2) {
								scroll_num = i;
								y=0;
								foldtoggle();
							}
							else add_lines += fold.length-1;
						}
					}
				}
				render();
			}
			else {
				if (num==0) num=1;
				else if (num >= lines.length) {
					if (!lines[lines.length-1][0]) num = lines.length-1;
					else num = lines.length;
				}
				if (num <= scroll_num){
					scroll_num = num-1;
					y=0;
				}
				else if (num >= scroll_num+Term.h){
					scroll_num = num-Term.h+1;
					y = num - scroll_num-1;
				}
				else y=num-1-scroll_num;
			}
			
		}
		if (edit_mode) quit();
		
		else render();
		return;
	}//»

	let arr = [];
	let metas = [".","*","+","?","[","(","{","/","^","$","\\"];
	for (let ch of scroll_search_str.split("")) {
		if (metas.includes(ch)) ch = "\\"+ch;
		arr.push(ch);
	}
	let usestr=arr.join("");

	let re;
	usestr = usestr.replace(/\)/g,"\\)");
	usestr = usestr.replace(/\]/g,"\\]");
	try {
		re = new RegExp(usestr,"g");
	}
	catch(e){
cerr(e);
return;
	}

	const gotmatch=(num)=>{
		if (line_colors[num]) return true;
		let line_str = lines[num].join("");
//		return (new RegExp(scroll_search_str)).test(line_str);
		return (new RegExp(usestr)).test(line_str);
	}

	let i=y+scroll_num;
	let donum = 0;
	let did_get_match = false;
	if (scroll_search_dir=="?") {//«
		if (i>0&&!if_start) i--;

		for (; i >= 0; i--) {
			if (scroll_num==0) break;
			if (!if_start) donum--;
			if (gotmatch(i)) {
				did_get_match = true;
				scroll_num+=donum;
				break;
			}
			if (if_start) donum--;
		}

	}//»
	else {//«
		if (i<lines.length&&!if_start) i++;
		for (; i < lines.length; i++) {
			if (!lines[i]) break;
			if (!if_start) donum++;
			if (gotmatch(i)) {
				did_get_match = true;
				scroll_num+=donum;
				break;
			}
			if (if_start) donum++;
		}
	}//»

	if (!did_get_match) {//«
		if (if_start||scroll_pattern_not_found) {
			stat_message = "Pattern not found";
			scroll_pattern_not_found = true;
		}
		else {
			stat_message = "No more matches";
		}
		render();
		return;
	}//»

	for (let j=0;j<Term.h;j++) {//«
		let num = i+j;

		if (!lines[num]) break;;

		if (!scroll_lines_checked[num]) {
			let line_str = lines[num].join("");
			let marr = [];
			while ((marr = re.exec(line_str)) !== null) {
				let obj = line_colors[num];
				if (!obj) obj = {};
				obj[marr.index]=[strlen, "black", "#ccc"];
				line_colors[num] = obj;
			}
			scroll_lines_checked[num]=true;
		}
	}//»
	render();
}//»

const wrap_lines=arr=>{//«
	for (let ln of arr){
		let wraparr = Term.wrapLine(ln).split("\n");
		let len = wraparr.length;
		let lenmin1 = len-1;
		for (let i = 0; i < len; i++) {
			let l = wraparr[i];
			let a = l.split("");
			if (i < lenmin1) a._continue = true;
			lines.push(a);
		}
	}
};//»
//»
//Obj/CB«

this.onreload=()=>{quit(true);};
this.onescape=()=>{//«
	let got=false;
	if (line_colors.length){
		got=true;
		line_colors.splice(0,line_colors.length)
	}
	if (stat_message){
		got=true;
		stat_message="";
	}
	if(got) render();
	return got;
};//»
this.onkeydown=(e, sym, code)=>{//«
	if (e && UPDOWN[sym]){
		e.preventDefault();
		e.stopPropagation();
	}
	if (this.stat_input_type) {//«
		if (sym=="ENTER_") {//«
			scroll_search_dir = this.stat_input_type;
			this.stat_input_type = false;
			if (stat_com_arr.length) {
				scroll_lines_checked = [];
				line_colors.splice(0,line_colors.length)
				scroll_search_str = stat_com_arr.join("");
				scroll_pattern_not_found = false;
				do_scroll_search(true);
			}
			return;
		}//»
		else if (sym=="LEFT_") {//«
			if (x > 0) x--;
		}//»
		else if (sym=="RIGHT_") {//«
			if (x < stat_com_arr.length) x++;
		}//»
		else if (sym=="BACK_") {//«
			if (x>0) {
				x--;
				stat_com_arr.splice(x, 1);
			}
			else {
				this.stat_input_type = false;
			}
		}//»
		else if (sym=="DEL_") {//«
			if (stat_com_arr.length) {
				stat_com_arr.splice(x, 1);
			}
		}//»
		else if (sym=="a_C") {//«
			if (x==0) return;
			x=0;
		}//»
		else if (sym=="e_C") {//«
			if (x==stat_com_arr.length) return;
			x=stat_com_arr.length;
		}//»
		render();
		return;
	}//»

	if (sym=="UP_") {//«
		if (line_select_mode && y > 0){
			y--;
		}
		else if (scroll_num - 1 >= 0) {
			scroll_num--;
		}
		else return;
		render();
	}//»
	else if (sym=="\x20_"){//«
		const{multilineSels: sels} = this;
		let n = y+scroll_num;
		if (sels && isBool(sels[n])){
			sels[n]=!sels[n];
			render();
		}
	}//»
	else if (sym=="DOWN_") {//«
//log(y+scroll_num);
		if (line_select_mode && y+num_stat_lines < Term.h-1){
			if (y+scroll_num === lines.length-1) return;
			y++;
		}
		else if (scroll_num+Term.h-num_stat_lines < lines.length) {
			scroll_num++;
//			y++;
		}
		render();
	}//»
	else if (sym=="PGUP_") {//«
		e.preventDefault();
		if (scroll_num == 0) {
			y=0;
			render();
			return;
		}
		let donum;
		if (scroll_num - Term.h > 0) {
			donum = Term.h;
			scroll_num -= Term.h-1;
		}
		else scroll_num = 0;
//		y=0;
		render();
	}//»
	else if (sym=="PGDOWN_") {//«
		e.preventDefault();
		let donum = Term.h-1;
//		if (scroll_num + donum-num_stat_lines >= lines.length) {
		if (scroll_num + donum >= lines.length) {
//log("!!!");
			y = lines.length-1-scroll_num;
			render();
			return;
		}
		scroll_num += donum;
		if (scroll_num + Term.h-num_stat_lines > lines.length) {
			scroll_num = lines.length - Term.h + num_stat_lines;
			if (scroll_num < 0) scroll_num = 0;
		}
		else{
		}
		y=0;
		render();
	}//»
	else if (sym=="HOME_") {//«
		if (scroll_num == 0) return;
		scroll_num = 0;
		y=0;
		render();
	}//»
	else if (sym=="END_") {//«
		if (scroll_num + Term.h - num_stat_lines >= lines.length) {
			return;
		}
		scroll_num = lines.length - Term.h + num_stat_lines;
		y = lines.length-1-scroll_num;
		if (scroll_num < 0) scroll_num = 0;
//		y=0;
		render();
	}//»
else if (sym=="ENTER_"){//«
	const{multilineEnterFuncs: funcs} = this;
	let n = y+scroll_num;
	if (funcs && funcs[n] instanceof Function){
		funcs[n]();
		return;
	}
//	if (line_select_mode) quit(true);
	if (line_select_mode) quit();
}//»
	else if (sym=="n_") {//«
		if (scroll_search_str) do_scroll_search();
	}//»
	else if (sym=="/_") {//«
		this.stat_input_type = "/";
		stat_com_arr = true;
		x=0;
		render();
	}//»
	else if (sym=="/_S") {//«
		this.stat_input_type = "?";
		stat_com_arr = true;
		x=0;
		render();
	}//»

}//»
this.onkeypress=(e, sym, code)=>{//«

	if (!this.stat_input_type) {
		if (this.exitChars){
			if (this.exitChars.includes(sym)){
				this.exitChar = sym;
				quit();
			}
		}
		else if (sym==="q") quit();
		return;
	}
	if (!(code >= 32 && code <= 126)) return;
	if (stat_com_arr===true) {
		stat_com_arr = [];
		return;
	}
	stat_com_arr.splice(x, 0, String.fromCharCode(code));
	x++;
	render();

}//»

//»
//defineProperty«
Object.defineProperty(this,"x",{get:()=>x});
Object.defineProperty(this,"y",{get:()=>y});
Object.defineProperty(this,"scroll_num",{get:()=>scroll_num});
Object.defineProperty(this,"line_select_mode",{get:()=>line_select_mode});
Object.defineProperty(this,"stat_com_arr",{get:()=>stat_com_arr});
Object.defineProperty(this, "stat_message", {
	get: () => stat_message,
	set: (s) => stat_message = s
});
//»
this.resize=(w, h)=>{
//cwarn("BVI RESIZE", w, h);
make_html();
get_grid();
render();
};
/*
this.resize=()=>{//«

//If we have no continues and no lines are greater than w, then we don't need to actually
//do anything;
	line_colors.splice(0,line_colors.length)
	const{w,h}=Term;
	let arr=[];
	let curln = null;
	let have_continue;
	let have_long;
	for (let ln of lines){
		if (ln._continue){
			have_continue = true;
			if (curln===null) curln = ln.join("");
			else curln += ln.join("");
		}
		else{
			if (curln!==null) {
				curln += ln.join("");
				arr.push(curln);
				curln = null;
			}
			else {
				let str = ln.join("");
				if (!have_continue && !have_long && str.length > w) have_long = true;
				arr.push(str);
			}
		}
	}
	if (!have_continue && !have_long){
		render();
		return;
	}
	lines.splice(0,lines.length)
	wrap_lines(arr);
	y=0;
	scroll_num = 0;
	render();
}//»
*/
this.init = (bytes_arg, fname, o={})=>{//«
bytes = bytes_arg;
num_bytes = bytes.length;
log(bytes);
//cwarn("INIT BVI");
//let num_bytes = 128;

//let arr = [];
//for (let i=0; i < num_bytes; i++) arr[i]=i;
//bytes = new Uint8Array(arr);
//for (let i=0; i < num_bytes; i++) bytes.set(i, i);
//log(bytes);
//bytes=bytes_arg;
//log(bytes);
let {opts}=o;
/*
this.command_str = o.command_str;
this.parSel = opts.parsel;
line_select_mode = o.lineSelect;
*/
return new Promise((Y,N)=>{

	filename=fname;
//	let if_dump = o.DUMP;
//	let func;
	lines=[];
	line_colors = [];
//	if (!if_dump) {
	this.stat_input_type = false;
	scroll_search_str = null;
	scroll_search_dir = null;
	scroll_num = 0;
	y=0;
	scroll_fname = fname;
//	less.cb = Y;
	app_cb = Y;
	bvi.fname = fname;
	num_stat_lines = 1;
//	}

//Man-page initialization (@WHFKDLG) was here

	bvi.fname = filename;
//	lines=[];
//	wrap_lines(linesarg);
	Term.actor = bvi;
	make_html();
	get_grid();
	render();

});

}//»

}


/*
const render=()=>{//«
	let slice_from_y = scroll_num;
	let slice_to_y = scroll_num + Term.nRows;
	let outarr = [];
	let usex = x;
	let usescroll = scroll_num;
	let uselines=[];
	for (let i=slice_from_y; i < slice_to_y; i++) {//«
		let ln = lines[i];
		if (ln){
			uselines.push(ln.slice());
			continue;
		}
		let noline = ['<span style="color: #6c97c4;">~</span>'];
		noline._noline = true;
		uselines.push(noline);
	}//»
//	let len = uselines.length;//«
//	if (len + Term.numStatLines != Term.h) donum = Term.h - Term.numStatLines;
//	else donum = len;//»
	let donum = uselines.length - num_stat_lines;
	for (let i = 0; i < donum; i++) {//«
		let arr = uselines[i];
		arr = arr.slice(0, Term.w);
		let ind;
		while((ind=arr.indexOf("&"))>-1) arr[ind] = "&amp;";
		while((ind=arr.indexOf("<"))>-1) arr[ind] = "&lt;";
		while((ind=arr.indexOf(">"))>-1) arr[ind] = "&gt;";

		if (!arr||(arr.length==1&&arr[0]=="")) arr = [" "];
//		let gotit = arr.indexOf(null);
//		if (gotit > -1) arr[gotit] = " ";
		let curnum = i+usescroll;
		let colobj = line_colors[curnum];
		if (colobj){//«
			let nums = Object.keys(colobj);
			for (let numstr of nums) {
				if (numstr.match(/^_/)) continue;
				let num1 = parseInt(numstr);
				let obj = colobj[numstr];
				if (obj[0] < 1){
cwarn("GOT INVALID colobj", obj);
					continue;
				}
				let num2 = num1 + obj[0]-1;
				let col = obj[1];
				let bgcol = obj[2];
				let str = '<span style="color:'+col+";";
				if (bgcol) str += "background-color:"+bgcol+";"
				if (!arr[num1]) str += '"> ';
				else str += '">'+arr[num1];
				arr[num1] = str;
				if (arr[num2]) arr[num2] = arr[num2]+"</span>";
				else arr[num2] = "</span>";
				if (num2 > Term.w) break;

			}
		}//»
		let s = arr.join("");
		outarr.push(s);

	}//»

	let{stat_input_type}=this;

	let stat_str;
	if (stat_message){//«
		stat_str = stat_message;
		stat_str = stat_str.replace(/&/g,"&amp;");
		stat_str = stat_str.replace(/</g,"&lt;");
		stat_message = null;
	}//»
	else if (stat_input_type) {//«
		let stat_x = this.x;
		let arr,ind;
		if (!stat_com_arr.slice) arr = [];
		else arr = stat_com_arr.slice();
		while((ind=arr.indexOf("&"))>-1) arr[ind] = "&amp;";
		while((ind=arr.indexOf("<"))>-1) arr[ind] = "&lt;";
		while((ind=arr.indexOf(">"))>-1) arr[ind] = "&gt;";
		if (stat_input_type=="s/") arr.push("/");
		if (!arr[stat_x]) arr[stat_x] = " ";
		let arrstr=arr.join("");
		arr[stat_x] = `<span style="background-color:${Term.curBG};color:${this.curFG}">${arr[stat_x]}</span>`;
		stat_str = stat_input_type + arr.join("");
	}//»
	else{//«
		let per = Math.floor(100*(usescroll+donum)/lines.length);
		if (per > 100) per = 100;
		let usename = (this.fname+" ")||"";
		stat_str = `${usename}${per}% of ${lines.length} lines (press q to quit)`;
//		if (!stat_input_type) stat_str = '<span style=background-color:#aaa;color:#000>'+stat_str+'</span>'
		stat_str = '<span style=background-color:#aaa;color:#000>'+stat_str+'</span>'
	}//»
	outarr.push(stat_str);
//PSNRHDK
//	Term.updateStatLines([stat_str]);
	renderDiv.innerHTML = outarr.join("\n");

};
this.render = render;
//»
*/
})();
