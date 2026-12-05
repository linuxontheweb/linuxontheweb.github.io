(()=>{"use strict";const APPNAME="dev.BinEdit";
/*12/5/26: Nothing "theoretically correct" here, just enough so the basic function of editing «
binary files usually works. 
»*/

//Notes«
//Let get rid of vis_mark_cur and replace it with the cur_pos()???
/*12/3/26«
@WNSMEIO Needed tp put the cursor's go_to in do_del_bytes, rather than in the later render.
There is an await in do_del_bytes which converts the new Blob into Uint8Array. This kind
of await'ing is what we need to watch out for in the rest of this.
»*/
/*12/2/26:«

Enter visual select mode by pressing 'v', then press right a few times, then press escape.
Then press right, and the position reported at the bottom left is a few greater that it
really is.

x vs vis_mark_cur vs cur_span? 
I think these should always be the same.
»*/
/*11/30/26: «
When doing the first backspace, after using the arrow key, the byte under the cursor gets
deleted, and then with ensuing backspaces, the byte before the cursor gets deleted (which
is correct).
»*/
/* 11/28/26: Need to figure out how to place the cursor back where it is meant to be after doing«
various edit operations (like inserting null bytes) that repaint the entire screem.
»*/
/*11/27/26: When editing the values, doing render() reverts back to the old values while«
make_lines() uses the new value that was put into bytes.
»*/
/*11/26/26:«

Want to escape the cur_span, and reset it at the upper right corner.

»*/
//»

//Imports«
const util = LOTW.api.util;
const globals = LOTW.globals;
//import { util, api as capi } from "util";
//import { globals } from "config";
const{NS}=globals;
const{log,cwarn,cerr, make, mkdv, isStr, toBytes}=util;

const{popin, popup}=globals.api.widgets;

const USE_CHAR_W = 16;
//»

LOTW.apps[APPNAME] = function(Win) {


//Var«

const {Main, Desk} = Win;
let ROW_STRIDE = 16;
let MAX_PG_SZ = 25000;
let lines;
let text_lines;
let bin_lines;
let bytes;
let nb, nb_len;
let nb_done;
let nlns;
let text_mode = false;
let x=0;
let y=0, scroll_num=0;
let w,h;
let ch_w;
let nrows,ncols;

let FF = "monospace";
let FW = "500";
let CURBG = "#00f";
let CURFG = "#fff";
let OVERLAYOP = "0.42";
let TCOL = "#e3e3e3";
let is_loading = false;
let stop_loading = false;
let did_stop_loading;
let check_stop_loading_interval;

let killed = false;
let start_byte;
let char_w;

let BASE=10;
let is_going_to = false;
let replace_mode = false;

let selected;

let yank_buffer;

//let vis_mark_mode = true;
let vis_mark_mode = false;
//let vis_mark_init = 5;
let vis_mark_init;
//let vis_mark_cur = 9;
let vis_mark_cur;

//»

//DOM«
let cur_span;
let cur_line;


let wrapdiv = make('div');
wrapdiv._bgcol="#000";
wrapdiv._pos="absolute";
//wrapdiv._loc(0,0);
//wrapdiv._r = 0;
wrapdiv._tcol = TCOL;
wrapdiv._fw = FW;
wrapdiv._ff = FF;
wrapdiv._fs=28;

wrapdiv.webkitFontSmoothing="antialiased";

wrapdiv.style.whiteSpace = "pre";

Main.appendChild(wrapdiv);
Main._over = "hidden";


let numdiv = make('div');
numdiv._pos="absolute";
numdiv._loc(0,0);
numdiv._w=100;
numdiv._h="100%";
numdiv._over="hidden";

//log(wrapdiv);
let tabdiv = make('div');
//tabdiv._padl="100px";
//tabdiv._w="100%";
tabdiv.style.userSelect = "text"
tabdiv._pos="absolute";
tabdiv.onclick=e=>{
    e.stopPropagation();
    setTimeout(_=>{
        if (window.getSelection().isCollapsed) textarea.focus();
    },10);
}
//log(wrapdiv);
tabdiv.style.tabSize = 4;

//numdiv._bgcol="#002";
wrapdiv.appendChild(numdiv);

wrapdiv.tabdiv = tabdiv;
wrapdiv.appendChild(tabdiv);

tabdiv._x=numdiv._w + 50;

let txtdiv = make('div');
txtdiv._pos="absolute";
txtdiv._w = "16em";
txtdiv._h = "100%";
txtdiv._x = 1000;
txtdiv._bgcol="#070707";
//txtdiv.style.borderLeft="1px dotted gray";
//txtdiv.innerHTML="0123456789abcdef";
//txtdiv.innerHTML="................";
wrapdiv._add(txtdiv);

let statdiv = make('div');
statdiv._pos="absolute";
statdiv._b = 0;
wrapdiv._add(statdiv);
statdiv.innerHTML="\xa0";

let textarea = make('textarea');//«
textarea.id = `textarea_${Win.id}`;
textarea.width = 1;
textarea.height = 1;
textarea.style.opacity = 0;
let areadiv = make('div');
areadiv._pos="absolute";
areadiv._loc(0,0);
areadiv._z=-1;
areadiv.appendChild(textarea);
this.areadiv = areadiv;
this.textarea = textarea; 
Main._tcol="black";
Main._bgcol="black";
Main._fs=19;
Main.appendChild(areadiv);
textarea.focus();
//»

const statbar = Win.statusBar;
statbar._w="100%";
statbar._dis="flex";
statbar.style.justifyContent="space-between";

const messdiv=mkdv();
const loaddiv = mkdv();
const perdiv=mkdv();
perdiv._padr=5;
statbar._add(messdiv, loaddiv, perdiv);

let cursor_mode = true;

//»

//Funcs«
const find_cursor=()=>{
//log(tabdiv);
//log("CUR_LINE",cur_line);
//log("CUR_SPAN",cur_span);
vis_mark_mode = false;
statdiv.innerHTML="";
render();

let got_cur;
if (cur_span) cur_span.off();
try{
// The normal cursor at x,y
got_cur = cur_line.children[x];
cur_span = got_cur;
cur_span.on();
return;
}
catch(e){
cerr(e);
}

try{
// The cursor at 0,y
cwarn("GOTO 0,y???");
got_cur = cur_line.children[0];
cur_span = got_cur;
cur_span.on();
return;
}catch(e){
cerr(e);
}

cur_line = tabdiv.children[0];
try{
// The cursor at 0,0
cwarn("GOTO 0,0???");
got_cur = cur_line.children[0];
cur_span = got_cur;
cur_span.on();
}catch(e){
cerr(e);
}

};
const set_val_of_cursor=(val)=>{//«
//log(bin_lines[ln_num][ln_x], bin_lines[ln_num][ln_x+1], `(${text_lines[ln_num][ln_x]})`);

	let ch_num = cur_pos();
	let byt;
	if (isStr(val)) byt = parseInt(`0x${val}`);
	else if (Number.isFinite(val)) byt = val;
//log(`bytes[${ch_num}] = ${byt}`);
	bytes[ch_num] = byt;
//log(bytes);
	let binch = byt.toString(16).lpad(2,"0")
//bin_lines[ln_num]
let ln_num = y+scroll_num;
let ln_x = x * 3;
bin_lines[ln_num][ln_x] = binch[0];
bin_lines[ln_num][ln_x+1] = binch[1];
if (byt >= 0x20 && byt <= 0x7e){
let ch = String.fromCharCode(byt);
cwarn(`${byt} -> ${ch}`);
//	text_lines[ln_num][ln_x] = ch;
	text_lines[ln_num][x] = ch;
}
else{
//	text_lines[ln_num][ln_x] = "\xa0";
//	text_lines[ln_num][x] = "\xa0";
	text_lines[ln_num][x] = ".";
}
	return binch;

};//»
const get_val_of_cursor=()=>{//«

//	let over_x = USE_CHAR_W + x;
//	let ry = (y+scroll_num-1)*USE_CHAR_W;
//	log(x, y, scroll_num);
//	let ch_num = ry+over_x;
	let ch_num = cur_pos();
	let byt = bytes[ch_num];
	let binch = byt.toString(16).lpad(2,"0")
	return binch;

};
const cur_pos = () => {//«
//	let over_x = USE_CHAR_W + x;
//cwarn("CUR_POS");
//log(`let over_x = USE_CHAR_W(${USE_CHAR_W}) + x(${x});`);
	let ry = (y+scroll_num)*USE_CHAR_W;
//log(`let ry = (y(${y})+scroll_num(${scroll_num})-1)*USE_CHAR_W;`);
	let ch_num = ry+x;
//log(`let ch_num = ry(${ry})+over_x(${over_x});`);
//log(`return ch_num(${ch_num})`);
//log(`return ch_num(${ch_num});`);
//log(ch_num);
	return ch_num;
};//»
//»
/*
const cur_pos = () => {//«
	let over_x = USE_CHAR_W + x;
//cwarn("CUR_POS");
//log(`let over_x = USE_CHAR_W(${USE_CHAR_W}) + x(${x});`);
	let ry = (y+scroll_num-1)*USE_CHAR_W;
//log(`let ry = (y(${y})+scroll_num(${scroll_num})-1)*USE_CHAR_W;`);
	let ch_num = ry+over_x;
//log(`let ch_num = ry(${ry})+over_x(${over_x});`);
//log(`return ch_num(${ch_num})`);
//log(`return ch_num(${ch_num});`);
	return ch_num;
};//»
*/
const stat_pos = ()=>{//«
	let num = cur_pos();
	let str = num.toString(BASE);
	messdiv.innerText=`\xa0\xa0Pos: ${str}`;
//	messdiv.innerText=`\xa0\xa0Pos: 0x${str}`;
};//»
const stat_mess = mess =>{
	messdiv.innerText = mess;
};
const stat=(opts={})=>{//«
//	messdiv.innerText='Spacebar toggles ascii view. Use the arrow/paging keys to scroll';
	stat_pos();
	if (is_loading) loaddiv.innerText=`Loading: ${Math.floor(100*(nb_done/nb))}%`;
	else if (opts.go_to) loaddiv.innerHTML=opts.go_to.toString(BASE);
	else loaddiv.innerText="";
	let from = scroll_num * (ch_w);
	let to = (scroll_num + h) * (ch_w);
	if (to > nb) to = nb;
	perdiv.innerText=`${from} - ${to} / ${nb}`;
};//»
const getgrid=()=>{//«
    let tdiv = tabdiv;
    let usech = "X";
    let str = "";
    let iter = 0;
    wrapdiv._over="auto";
//log("USE_CHAR_W", USE_CHAR_W);
    while (true) {
        if (Win.killed) return;
        str+=usech;
        tdiv.innerHTML = str;
//log();
        if (USE_CHAR_W || ( tdiv.scrollWidth+100 > wrapdiv._w )) {
			tdiv.innerHTML = usech.repeat(str.length-1);
//          wrapdiv._w = tdiv.clientWidth;
			ncols = str.length - 1;
			char_w = Math.floor(ncols/3)
			if (!USE_CHAR_W) break;
			else if (char_w === USE_CHAR_W) break;
//log(ncols, char_w);
        }
        iter++;
        if (iter > 1000) {
log(wrapdiv);
            cwarn("INFINITE LOOP ALERT DOING WIDTH: " + tdiv.scrollWidth + " > " + w);
            return
        }
    }
    str = usech;
    iter = 0;
    while (true) {
        tdiv.innerHTML = str;
        if (tdiv.scrollHeight > wrapdiv._h) {
            let newarr = str.split("\n");
            newarr.pop();
            tdiv.innerHTML = newarr.join("\n");
            wrapdiv._h = tdiv.clientHeight;
            nrows = newarr.length;
            break;
        }
        str+="\n"+usech;
        iter++;
        if (iter > 100000) {
log(wrapdiv);
            return cwarn("INFINITE LOOP ALERT DOING HEIGHT: " + tdiv.scrollHeight + " > " + h);
        }
    }
    tdiv.innerHTML="";
    wrapdiv._over="hidden";
cwarn(`${ncols}x${nrows}`);
}//»
const render = (opts={}, which) =>{//«
	selected = [];
	let {fast, go_to}=opts;
//cwarn(`GOTO: ${go_to}`, which);
	if (!Number.isFinite(go_to)) go_to = cur_pos();
	let usescroll = scroll_num;
	let scry = usescroll;
	let slicefrom = scry;
	let sliceto = scry + nrows - 1;

	let uselines=[];
	numdiv.innerHTML="";
	tabdiv.innerHTML="";
	txtdiv.innerHTML="";
	let from = scroll_num * (ch_w);
	let lnno = 0;

	for (let i=slicefrom; i < sliceto; i++) {
		let ln = bin_lines[i];
		if (!ln) uselines.push([""]);
		else {
			let newln = ln.slice(0,w);
			uselines.push(newln);
		}
		let ndv = make('div');
		ndv.innerHTML=(((scroll_num + lnno) * (ch_w)).toString(BASE)).padStart(nb_len, "0");
		numdiv._add(ndv);
		lnno++;
	}

	let outarr = [];
	let len = uselines.length;
	let donum = len;
	let iter=0;
	let cpos = cur_pos();

	for (let i = 0; i < donum; i++) {//«
		let arr = uselines[i];
		let ind;
		let ln = arr.join("");
		let lnarr = ln.split(" ");
		lnarr.pop();
		let lndv = mkdv();
		for (let n of lnarr){
			let nsp = make("span");
			nsp._which = iter+from;
			nsp.on=()=>{//«
				nsp._bgcol="#00f";
				nsp._tcol="#ccc";
//				nsp._fw="bold";
			};//»
			nsp.sel=()=>{//«
				nsp._bgcol = "#ccc";
				nsp._tcol = "#000";
				selected.push(nsp);
			};//»
/*
			nsp.onclick = ()=>{//«
				if (cur_span) cur_span.off();
				nsp.on();
				cur_span = nsp;
//cwarn("HOW TO FIGURE OUT THE CORRECT X,Y POSITION OF THIS SPAN?");
				let iter=0;
				let cur = nsp;
				while (cur.previousSibling){
					cur = cur.previousSibling;
					iter++;
				}
				x = iter;
				cur = nsp.parentNode;
				iter=0;
				while (cur.previousSibling){
					cur = cur.previousSibling;
					iter++;
				}
				y = iter;
log(`CUR_POS: ${x},${y}`);
//let par = nsp.parentNode;
//let iter=0;
//for (let child of par.children){
//if (child === nsp){
//cwarn(`GOT X: ${x}`);
//x = iter;
//break;
//}
//iter++;
//}
			};//»
*/
			nsp.x_pos = ()=>{
				let cur_line = nsp.parentNode;
				let kids = Array.from(cur_line.children);
				let which = kids.indexOf(cur_span);
				if (which == -1) return 0;
				return which;
			};
			let which = iter+from;
			nsp._iter = which;
			if (Number.isFinite(go_to)){
				if (which===go_to){
					if (cur_span) cur_span.off();
					cur_span = nsp;
					nsp.on();
				}
			}
			if (vis_mark_mode){
//				if (vis_mark_cur < vis_mark_init  && which > vis_mark_cur && which <= vis_mark_init) {
				if (cpos < vis_mark_init  && which > cpos && which <= vis_mark_init) {
					nsp.sel();
				}
//				else if (vis_mark_cur > vis_mark_init  && which < vis_mark_cur && which >= vis_mark_init) {
				else if (cpos > vis_mark_init  && which < cpos && which >= vis_mark_init) {
					nsp.sel();
				}
			}
			nsp.off=()=>{//«
				loaddiv.innerHTML="";
				nsp._bgcol="";
				nsp._tcol="";
				nsp._fw="";
			};//»
			nsp.innerHTML = n+"&nbsp;";
			lndv.appendChild(nsp);
			iter++;
		}
		tabdiv._add(lndv);
		if (i==y) {
			cur_line = lndv;
		}
	}//»

	let use_text_lines = text_lines.slice(scroll_num, scroll_num+len);
	let text_lines_str="";
	for (let i=0; i < use_text_lines.length; i++){
		text_lines_str+=use_text_lines[i].join("")+"\n";
	}
	txtdiv.innerText = text_lines_str;
	stat({go_to});

};//»
const make_lines = (opts={})=>{//«
//log("MAKE_LINES");
	if (is_loading) return;
	let go_to = opts.go_to;
	if (!go_to) go_to = 0;
	bin_lines=[];
	text_lines=[];
	let _pgsz = ch_w*h;
	let pgsz = _pgsz;
	while (pgsz < MAX_PG_SZ) pgsz += _pgsz;
	let i=0;
	let finished = false;
	is_loading = true;
	nb_done = i;
	const dopage=()=>{
		if (stop_loading){
			did_stop_loading = true;
			return;
		}
		if (killed) return;
		let to = i+pgsz;
		if (to >= nb) {
			to = nb;
			finished = true;
		}
		stat();
		for (; i < to; i+=ch_w){
			nb_done = i;
			let binln=[];
			let txtln = [];
//			let txtln = "";
			for (let j=i; j < i+ch_w; j++){
				if (j >= nb) break;
				let byt = bytes[j];
				let binch = byt.toString(16).lpad(2,"0")
				binln.push(binch[0],binch[1]," ")
//				if (byt >= 33 && byt <= 126) txtln.push(String.fromCharCode(byt),"\xa0"," ");
				if (byt >= 33 && byt <= 126) txtln.push(String.fromCharCode(byt));
//				if (byt >= 33 && byt <= 126) txtln+=String.fromCharCode(byt);
				else{
//					txtln+=".";
					txtln.push(".");
//					txtln.push("\xa0","\xa0"," ");
				}
/*
				else {
					txtln.push(
					'<span style="opacity:0.75"'
					binch[0],binch[1], 
					'</span>'," "
					)
				}
*/
//				else txtln.push("\xa0","\xa0"," ");
			}
			text_lines.push(txtln);
			bin_lines.push(binln);
		}
		if (finished) {
			is_loading = false;
			stat();
			if (start_byte){
				scroll_num = Math.floor(start_byte/Math.floor(ncols/3));
				render({go_to}, 2);	
			}
		}
		else {
			setTimeout(()=>{
				dopage();
			},0);
		}
	}
	dopage();
//	render({go_to: 0});
	render({go_to}, 3);
};//»

const resize=(if_init)=>{//«
//	if (!lines) return;
//log("HELLO");
	start_byte = char_w*scroll_num;
	let char_w_hold = char_w;
	wrapdiv._w=Main.clientWidth;
	wrapdiv._h=Main.clientHeight;
    ncols=nrows=0;
	getgrid();
	if (char_w === char_w_hold) return render({}, 4);
	if (check_stop_loading_interval) {
		clearInterval(check_stop_loading_interval);
		check_stop_loading_interval = null;
	}
	if (!is_loading) return reinit();
	did_stop_loading = false;
	stop_loading = true;
	check_stop_loading_interval = setInterval(()=>{
		if (did_stop_loading){
			clearInterval(check_stop_loading_interval);
			check_stop_loading_interval = null;
			did_stop_loading = false;
			stop_loading = false;
			reinit();
		}
	}, 0);
};//»
const reinit=()=>{//«
	is_loading = false;
	tabdiv.innerHTML="";
	init();
}//»
const init = () =>{//«
	y=0;
	scroll_num=0;
	wrapdiv._w=Main.clientWidth;
	wrapdiv._h=Main.clientHeight;
    ncols=nrows=0;
    getgrid();
    if (!(ncols&&nrows)) return;
    w = ncols;
    h = nrows;
	ch_w = Math.floor(ncols/3);
	make_lines();
//	render({go_to: 0});
};//»

const goto_num = async()=>{//«
	if (is_going_to) return;
	is_going_to = true;

	let num = await popin(`Goto: 0-${nb-1}`, {enterOK: true});
	is_going_to = false;
	if (!num) return;
	num = parseInt(num);
	if (isNaN(num)) return;
	if (num<0) num=0;
	else if (num > nb-1) num = nb-1;
	scroll_num = Math.floor(num/ch_w);
	render({go_to: num}, 6);
}//»
const do_copy_bytes = async(pos, num)=>{//«
//log("YANK");
yank_buffer = bytes.slice(pos-num, pos);
vis_mark_mode = false;
statdiv.innerHTML="";
render();
stat_mess(`Yanked ${yank_buffer.length} bytes`);
};//»
const do_del_bytes = async(pos, num, opts={})=>{//«
//log(`pos(${pos})  num(${num})`);
	if (num > pos){
cwarn(`Cannot delete num (${num}) > cur_pos(${pos}) bytes`);
		return;
	}
//cwarn(`do_del_bytes: pos=${pos}  num=${num}`);
	let go_to;
	if (Number.isFinite(opts.go_to)) go_to = opts.go_to;
	else go_to = cur_pos();
//log("GOTO", go_to);
	yank_buffer = bytes.slice(pos-num, pos);
	let slice1 = bytes.slice(0, pos - num);
	let slice2 = bytes.slice(pos);
	let new_blob = new Blob([slice1, slice2]);
	let new_bytes = await toBytes(new_blob);
	bytes = new_bytes;
	nb = bytes.length;
	nb_len = (nb.toString(BASE)).length;
	for (let i=0; i < num; i++) key_left();
	make_lines({go_to});
};//»
const try_del_bytes = async()=>{//«
	if (vis_mark_mode) return;
	let num_str = await popin(`Delete how many bytes?`, {enterOK: true});
	if (!num_str) return;
	let num = num_str.ppi();
	if (isNaN(num)) return;
	/*Get two slices: 0 -> x-num
	*/
	do_del_bytes(cur_pos(), num);
	for (let i=0; i < num; i++) key_left();
};//»
const del_one_byte = async()=>{//«
//cwarn("DEL_ONE");
	let pos = cur_pos();
	let num = 1;
	yank_buffer = bytes.slice(pos-num+1, pos+1);
	let slice1 = bytes.slice(0, pos - num + 1);
	let slice2 = bytes.slice(pos + 1);
	let new_blob = new Blob([slice1, slice2]);
	let new_bytes = await toBytes(new_blob);
	bytes = new_bytes;
	nb = bytes.length;
	nb_len = (nb.toString(BASE)).length;
	if (pos == nb && pos > 0) {
		key_left();
		pos--;
	}
	make_lines({go_to: pos});

};//»

const try_append_bytes = async()=>{//«
	if (cur_span && cur_span.toggled) return;
	let num_str = await popin(`Append how many bytes?`, {enterOK: true});
	if (!num_str) return;
	let num;
	if (num_str==="a") num = 1;
	else num = num_str.ppi();
	if (isNaN(num)) return;
	let pos = cur_pos();
	let begin = bytes.slice(0, pos+1);
	let end = bytes.slice(pos+1);
	let added = new Uint8Array(num);
	let new_blob = new Blob([begin, added, end]);
	start_byte = 0;
	bytes = await toBytes(new_blob);
	nb = bytes.length;
	nb_len = (nb.toString(BASE)).length;
	let scroll_num_hold = scroll_num;
	init();
	scroll_num = scroll_num_hold;
	render({go_to: pos}, 7);
};//»
const try_ins_bytes = async()=>{//«
if (cur_span && cur_span.toggled) return;
let num_str = await popin(`Insert how many bytes?`, {enterOK: true});
if (!num_str) return;

let num;
if (num_str==="i") num = 1;
else num = num_str.ppi();
//let num = num_str.ppi();
if (isNaN(num)) return;
let pos = cur_pos();
//log(`Add ${num} bytes at pos: ${pos}`);
let begin = bytes.slice(0, pos);
let end = bytes.slice(pos);
let added = new Uint8Array(num);
let new_blob = new Blob([begin, added, end]);
start_byte = 0;
bytes = await toBytes(new_blob);
nb = bytes.length;
nb_len = (nb.toString(BASE)).length;
init();
cwarn("GOTO:", pos);
render({go_to: pos}, 8);

};//»
const do_paste = async(buf, if_ins)=>{//«
	let add_1;
	if (if_ins) add_1 = 0;
	else add_1 = 1;
	let pos = cur_pos();
	let begin = bytes.slice(0, pos+add_1);
	let end = bytes.slice(pos+add_1);
	let added = buf;
	let new_blob = new Blob([begin, buf, end]);
	bytes = await toBytes(new_blob);
	nb = bytes.length;
	nb_len = (nb.toString(BASE)).length;
	let scroll_num_hold = scroll_num;
//	init();
	make_lines({go_to: pos});
//	scroll_num = scroll_num_hold;
//	render({go_to: pos}, 9);
};//»
const last_physical_span_on = () => {
		if (cur_span) cur_span.off();
		let usenum=1;
		cur_line = tabdiv.children[tabdiv.children.length-1];
		while (!cur_line.innerHTML){
			cur_line = tabdiv.children[tabdiv.children.length-usenum];
			usenum++;
			if (usenum > 200){
cerr("INF LOOP");
			}
		}
//log(cur_line);
		cur_span = cur_line.children[cur_line.children.length-1];
		cur_span.on()
};
const move_up = ()=>{//«
	if (cur_line.previousSibling){//«
		y--;
		cur_line = cur_line.previousSibling;
		cur_span.off();
		cur_span = cur_line.children[x];
		if (cur_span) cur_span.on();
		else{
			x=0;
			cur_span = cur_line.children[x];
			if (cur_span) cur_span.on();
		}
	}//»
	else if (scroll_num > 0){//«
		scroll_num--;
		render({}, 19);
		cur_line = tabdiv.children[0];
		cur_span.off()
		cur_span = cur_line.children[x];
		cur_span.on()
	}//»
	else{
//			cwarn("TOP!");
	}
};//»
const move_left_or_up = ()=>{//«
if (!cur_span) {
	last_physical_span_on();
	return;
}
if (cur_span.previousSibling){//«
//log(1);
	cur_span.off();
//log(1, cur_span);
	cur_span = cur_span.previousSibling;
//log(2, cur_span);
	cur_span.on();
	x--;
}//»
else if (cur_line.previousSibling){//«
	y--;
	cur_line = cur_line.previousSibling;
	cur_span.off();
	x = cur_line.children.length-1;
	cur_span = cur_line.children[x];
	if (cur_span) cur_span.on();
}//»
else if (scroll_num > 0){//«
	scroll_num--;
	render({}, 11);
	cur_line = tabdiv.children[0];
	x = cur_line.children.length - 1;
	cur_span.off();
	cur_span = cur_line.children[x];
	cur_span.on();
}//»
};//»
const key_left = ()=>{//«
if (vis_mark_mode){//«
	if (cur_pos() == 0) return;
	vis_mark_cur--;
//	x--;
	move_left_or_up();
	render({}, 10);
	return;
}//»
if (!cur_span || cur_span.toggled) return;
move_left_or_up();

stat_pos();
};//»
const key_up = ()=>{//«
	if (vis_mark_mode){//«
		vis_mark_cur-=ROW_STRIDE;
		if (vis_mark_cur < 0) vis_mark_cur = 0;
		if (y > 0){
			y--;
		}
		else if (scroll_num && !cur_line.previousSibling) {
			scroll_num--;
			cur_line = tabdiv.children[0];
		}
//move_up();
		render({}, 17);
		return;
	}//»
//	if (!cur_span) return;

	if (!cur_span) {//«
		if (scroll_num == 0) return;
		scroll_num--;
		render({}, 18);
		return;
	}//»
	if (cur_span.toggled) return;
	move_up();
	stat_pos();
}//»
const move_down = ()=>{//«
if (cur_span.nextSibling){//«
	cur_span.off();
	cur_span = cur_span.nextSibling;
	cur_span.on();
	x++;
}//»
else if (cur_line.nextSibling){//«
	y++;
	cur_span.off();
	cur_line = cur_line.nextSibling;
	x=0;
	cur_span = cur_line.children[x];
	if (!cur_span) return;
	cur_span.on();
}//»
else{//«
	scroll_num++;
	render({}, 13);
	x=0;
	cur_line = tabdiv.children[tabdiv.children.length-1];
	cur_span.off();
	cur_span = cur_line.children[x];
	if (!cur_span) return;
	cur_span.on();
}//»
};//»
const key_right = ()=>{//«
	if (vis_mark_mode){
		if (cur_pos()>=nb) {
			render();
			return;
		}
		vis_mark_cur++;
/*
		if (!cur_span.nextSibling){
			if (!cur_line.nextSibling){
				scroll_num++;
				x=0;
			}
		}
		else x++;
*/
		x++;

		if (!cur_span.nextSibling){
			if (!cur_line.nextSibling){
				scroll_num++;
				x=0;
			}
		}

		render({}, 12);
		return;
	}
	if (!cur_span || cur_span.toggled) return;
	if (cur_pos() + 1 > nb - 1){
		return;
	}
	move_down();
	stat_pos();
}//»
const key_down = ()=> {//«
	if (vis_mark_mode){//«
//cwarn("VIS_MARK_CUR DOWN");
		vis_mark_cur+=ROW_STRIDE;
		if (vis_mark_cur >= nb) {
//log("HELLO?");
			vis_mark_cur = nb-1;
			render();
			return;
		}
		if (cur_line.nextSibling){
//log
			cur_line = cur_line.nextSibling;
			y++;
		}
		else {
log("SCR_DOWN");
			scroll_num++;
			cur_line = tabdiv.children[tabdiv.children.length-1];
		}
		render({}, 14);
		return;
	}//»
	if (!cur_span) return;
	if (cur_span.toggled) return;
	if (cur_pos() + 16 > nb - 1){//«
//log(`4: ${cur_pos() + 16} > ${nb-1}`);
		let go_fwd = 16;
		let use_cur = cur_pos();
		while (go_fwd >= 0 && use_cur + go_fwd > nb - 1){
			go_fwd--;
		}
		for (let i=0; i < go_fwd; i++) key_right();
		return;
	}/* » */
	if (cur_line.nextSibling){/* « */
		y++;
		cur_line = cur_line.nextSibling;
		cur_span.off();
		cur_span = cur_line.children[x];
		cur_span.on();
	}/* » */
	else{//«
		scroll_num++;
		render({}, 15);
		cur_line = tabdiv.children[tabdiv.children.length-1];
		if (cur_line.children[x]) {
			cur_span.off();
			cur_span = cur_line.children[x];
			cur_span.on();
		}
		else{
			scroll_num--;
			render({}, 16);
		}
	}//»
	stat_pos();
}//»

const key_enter = ()=>{//«
	if (!cur_span) return;
	if (text_mode){
		cwarn("Not editing value in text mode");
		return;
	}
	if (cur_span.toggled) {//«
//log("CUR_SPAN.toggled");
		let strval;
		let newval = cur_span._input.value;
		if (newval.match(/^[0-9a-f][0-9a-f]?$/i)){
			strval = set_val_of_cursor(parseInt(`0x${newval}`));
//log("DID SET", strval);
		}
		else{
cwarn("Ignoring the value");
			strval = get_val_of_cursor();
		}
		cur_span.innerHTML=`${strval[0]}${strval[1]} `;
		delete cur_span.toggled;
		cur_span.on();
		if (replace_mode){
			if(cur_pos()+1== nb){
				cwarn("AT THE END");
			}
			else {
				key_right();
				key_enter();
			}
		}
	}//»
	else {//«
		cur_span.toggled=true;
		cur_span.off();
		let r = cur_span.getBoundingClientRect();
		let inp = make("input");
		inp.onmousedown = (e) => {//«
			e.stopPropagation();
			inp.focus();
		};//»
		inp.onclick=e=>{//«
			e.stopPropagation();
			inp.focus();
		}//»
		inp.oninput=(e)=>{//«
			let dat = e.data;
			if (dat===null) return;
			let val = inp.value;
			if (!dat.match(/[0-9a-f]/i)){
				if (val.length==1) inp.value="";
				else if (val.length==2){
					if (dat == val[0]) inp.value = val[1];
					else if (dat == val[1]) inp.value = val[0];
				}
			}
		}//» 
		inp.style.maxWidth = `${r.width-7}px`;
		inp.setAttribute("maxlength", 2);
		inp._ff="monospace";
		inp.type="text";
		inp._fs = 21;
		cur_span.innerHTML="";
		cur_span._add(inp);
		cur_span._input = inp;
		let binch = get_val_of_cursor();
		setTimeout(()=>{
			inp.value = binch;
			inp.focus();
			inp.select();
		}, 0);
	}//»
}//»

const key_pgdown = ()=>{//«
	if (cur_span && cur_span.toggled) return;
	if(scroll_num+1+h>bin_lines.length)return;
	scroll_num+=h;
	if (scroll_num+h > bin_lines.length) scroll_num = bin_lines.length-h;
	render({}, 20);

	cur_line = tabdiv.children[tabdiv.children.length-1];
	if (cur_span) cur_span.off();
	let old_cur = cur_span;
	cur_span = cur_line.children[x];
	if (!cur_span) cur_span = old_cur;
	cur_span.on();
	stat_pos();
};//»
const key_pgup = ()=>{//«
	if (cur_span && cur_span.toggled) return;
	scroll_num -=h;
	if (scroll_num<0)scroll_num=0;
	render({}, 21);
	cur_line = tabdiv.children[0];
	if (cur_span) cur_span.off();
	cur_span = cur_line.children[x];
	cur_span.on();
	stat_pos();
};//»
const key_home = ()=> {//«
	if (cur_span && cur_span.toggled) return;
	if (scroll_num == 0 ) return;
	scroll_num=0;
	render({}, 22);
	stat_pos();
};//»
const key_end = ()=> {//«
	if (cur_span && cur_span.toggled) return;
	if (scroll_num == bin_lines.length-h) return;
	scroll_num = bin_lines.length-h;
	render({}, 23);
	stat_pos();
};//»

const key_del = async (if_cp)=>{//«
if (!vis_mark_mode) return del_one_byte();

let use_init = vis_mark_init;
let use_cur = cur_pos();
if (use_init > use_cur) {
	let tmp = use_init;
	use_init = use_cur+1;
	use_cur = tmp+1;
}
let go_to_off = 0;
if(use_cur == nb && nb > 0){
	go_to_off = 1;
}

if (if_cp) do_copy_bytes(use_cur, use_cur-use_init);
else do_del_bytes(use_cur, use_cur-use_init, {go_to: use_init-go_to_off});//WNSMEIO

vis_mark_mode = false;
statdiv.innerHTML="";

};//»

/*
const OLD_key_del = async(if_cp) => {//«
	if (vis_mark_mode){
let use_init = vis_mark_init;
let use_cur = cur_pos();
log(use_cur, nb, x);
let go_to; 
let go_to_off = 0;
if(use_cur == nb && nb > 0){
go_to_off = 1;
//go_to = use_cur-1;
log("HELLO?", use_cur);
//x--;
}
		if (use_init > use_cur) {
			let tmp = use_init;
			use_init = use_cur+1;
			use_cur = tmp+1;
		}
//log(`init: ${use_init}, cur: ${use_cur}`);
//		if (use_init < use_cur) {
		if (if_cp) do_copy_bytes(use_cur, use_cur-use_init);
//		else do_del_bytes(use_cur, use_cur-use_init, {go_to: use_init});//WNSMEIO
		else do_del_bytes(use_cur, use_cur-use_init, {go_to: use_init-go_to_off});//WNSMEIO
//		}
//key_right(); key_ri

		vis_mark_mode = false;
//		render({go_to: vis_mark_init}, 1);
//		render({}, 1);
//key_left();
//key_left();
	}
	else del_one_byte();
};//»
*/


const key_a_ctrl = ()=>{//«
//if (vis_mark_mode){
//log("a_C in vis_mark_mode!");
//}
//else {
	if (cur_span) cur_span.off();
	x=0;
	cur_span = cur_line.children[x];
	cur_span.on();
if (vis_mark_mode) render();
//}
};//»
const key_e_ctrl = ()=>{//«
//if (vis_mark_mode){
//log("e_C in vis_mark_mode!");
//}
//else {
	if (cur_span) cur_span.off();
	x = cur_line.children.length-1;
	cur_span = cur_line.children[x];
	cur_span.on();
if (vis_mark_mode) render();
//}
};//»

const toggle_text_mode = ()=>{//«
	text_mode = !text_mode;
	render({}, 24);
};//»
const toggle_base_of_line_nums = ()=> {//«
	if (BASE==10) BASE=16;
	else BASE=10;
	nb_len = (nb.toString(BASE)).length;
	render({}, 25);

}//»
/*
const x_pos_from_cur_span = ()=>{//«
	x = cur_span.x_pos();
};//» 
*/
//»

//CBs«

this.onresize=resize;
this.onloadfile=arg=>{//«
//cwarn("BINEDIT!!!");
	start_byte = 0;
	bytes=arg;
	nb = bytes.length;
	nb_len = (nb.toString(BASE)).length;
	init();
};//»
this.onkill = () => {//«
	killed = true;
	lines = text_lines = bin_lines = null;
	if (check_stop_loading_interval){
		clearInterval(check_stop_loading_interval);
	}
};//»
this.onappinit = ()=>{
bytes = new Uint8Array(0);
};
//const open_new_window = ()=>{
//cwarn("OPEN NEW!");
///}
const open_new_window=()=>{
//log(Win.appName);
	LOTW.Desk.api.openApp(Win.appName, {force: true})
};
const save_context_cb = async()=>{//«
//cwarn(`SAVE_CB (FP:${!!Win.fullpath})`);
//log(`FP<${Win.fullpath}>`);
if (globals.read_only) return popup("Cannot save in 'read only' mode");
let rv = await Win.saveFile();
if (Number.isFinite(rv)) {
    messdiv.innerText = `${rv} bytes written`;
//  Win.saveFlash();
}
};//»
this.getContext = ()=>{//«
//  if (view_only) return [];
    let as="";
    if (!Win.fullpath) as = "\xa0as...";
//  let use_save = view_only ? undefined : save_context_cb;
    let arr = ["New::Alt+w", open_new_window, `Save${as}::Ctrl+s`, save_context_cb]
/*«
    if (!Win.fullpath){
        arr.push("Set\xa0file\xa0extension");
        let ext_func_arr=[];
        for (let i=0; i < EXTENSIONS.length; i++){
            if (i===USE_EXT) continue;
            ext_func_arr.push(EXTENSIONS[i],()=>{USE_EXT = i;});
        }
        arr.push(ext_func_arr);
        arr.push(`Current\xa0Ext:\xa0${EXTENSIONS[USE_EXT]}`,null);
    }
»*/
    return arr;
};//»
this.getValue = ()=>{//«
if (!bytes) return new Uint8Array(0);
return bytes;
};//»


//»
this.onescape=()=>{//«
log("ESCAPE!");
if (!cur_span) {
x=y=scroll_num=0;
vis_mark_mode = false;
statdiv.innerHTML="";
render();
	return true;
}
//x_pos_from_cur_span();
x = cur_span.x_pos();

replace_mode = false;

if (selected){
for (let sp of selected) {
	sp.off();
}
}
let go_to;
if (vis_mark_mode){
if (vis_mark_cur < vis_mark_init){ 
	go_to = vis_mark_cur+1;
}
else {
	go_to = vis_mark_init;
}
//render({go_to});
render({}, 26);
}
else if (cur_span.toggled) {
	let binch = get_val_of_cursor();
	cur_span.innerHTML=`${binch[0]}${binch[1]} `;
	delete cur_span.toggled;
	go_to = cur_pos();
}
vis_mark_mode=false;
statdiv.innerHTML="";
vis_mark_init = vis_mark_cur = null;
render({}, 27);
//render({go_to});
//else{
//cwarn("NOT");
//}
return true;
};//»
this.onkeydown=async(e,k)=>{//«

if (k=="ENTER_") key_enter();
else if (k=="RIGHT_") key_right();
else if(k=="LEFT_") key_left();
else if (k=="DOWN_") key_down();
else if (k=="UP_") key_up();
///*
else if (k=="BACK_"){//«
if (cur_span.toggled) return;

if (cur_pos()==0) return;
key_left();
key_del();
//render();
//do_del_bytes(cur_pos()+1, 1);
//do_del_bytes(cur_pos(), 1);
//do_del_bytes(cur_pos()+1, 1);
}//»
//*/
else if(k=="PGDOWN_") key_pgdown();
else if(k=="PGUP_") key_pgup();
else if (k=="HOME_") key_home();
else if (k=="END_") key_end();
//else if (k=="\x20_") toggle_text_mode();
	
else if (k=="/_") {
log(scroll_num);
	goto_num();
}
else if (k=="h_") toggle_base_of_line_nums();

else if (k=="i_") try_ins_bytes();
//else if (k=="RIGHT_C") try_ins_bytes();
else if (k=="a_") try_append_bytes();

//else if (k=="LEFT_C") try_del_bytes();
	
else if (k=="m_"){//«
	let ln_num = y+scroll_num;
	let ln_x = x * 3;
	log(bin_lines[ln_num][ln_x], bin_lines[ln_num][ln_x+1], `(${text_lines[ln_num][ln_x]})`);
}//»
else if (k=="p_"){//«
//cwarn(cur_pos());
if (!yank_buffer) return;
//log("PASTE", yank_buffer);
do_paste(yank_buffer);
}//»
else if (k=="p_S"){//«
//cwarn(cur_pos());
if (!yank_buffer) return;
do_paste(yank_buffer, true);
}//»
else if (k=="l_"){//«
log(cur_line, cur_line.nextSibling);
}//»
else if (k=="r_"){//«
cwarn("RENDER");
render({}, 28);
}//»
else if (k=="s_C"){
save_context_cb();
}
///*
else if (k=="DEL_"||k=="x_"){
if (replace_mode) return;
key_del();
}
//*/
else if (k=="r_S"){//«
if (vis_mark_mode) return;
replace_mode = !replace_mode;
cwarn("REPLACE MODE", replace_mode);
if (replace_mode) {
//log("ENTER");
	key_enter();
statdiv.innerHTML = "-- REPLACE --";
}
else {
	cwarn("NOTHING")
	statdiv.innerHTML = "";
}
}//»
else if (k=="v_"){/* « */
if (replace_mode) return;
vis_mark_mode=!vis_mark_mode;
//cwarn("VIS_MARK_MODE",vis_mark_mode);
	if (vis_mark_mode){
		vis_mark_init = vis_mark_cur = cur_pos();
		statdiv.innerHTML="-- VISUAL --";
	}
}/* » */
else if (k=="0_"){/* « */
if (cur_span && cur_span.toggled){
return;
}
	if (cur_span) cur_span.off();
	x=y=0;
	cur_line = tabdiv.children[y];
	cur_span = cur_line.children[x];
	cur_span.on();
	render();
}/* » */
else if (k=="a_C") key_a_ctrl();
else if (k=="e_C") key_e_ctrl();

else if (k=="t_"){
log(text_lines);
}
else if (k=="c_") {
if (replace_mode) return;
	find_cursor();
}

else if (k=="y_"){
if (replace_mode) return;
key_del(true);
}
/*
else if (k=="x_S"){
log("SHIFT_X!");
x_pos_from_cur_span();
}
*/
//else if (k=="e_"){
//render({go_to: 30});
//}
};//»

}

})();
