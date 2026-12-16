(()=>{var ve=()=>{};var De=function(t){let e=[],n=0;for(let r=0;r<t.length;r++){let i=t.charCodeAt(r);i<128?e[n++]=i:i<2048?(e[n++]=i>>6|192,e[n++]=i&63|128):(i&64512)===55296&&r+1<t.length&&(t.charCodeAt(r+1)&64512)===56320?(i=65536+((i&1023)<<10)+(t.charCodeAt(++r)&1023),e[n++]=i>>18|240,e[n++]=i>>12&63|128,e[n++]=i>>6&63|128,e[n++]=i&63|128):(e[n++]=i>>12|224,e[n++]=i>>6&63|128,e[n++]=i&63|128)}return e},mt=function(t){let e=[],n=0,r=0;for(;n<t.length;){let i=t[n++];if(i<128)e[r++]=String.fromCharCode(i);else if(i>191&&i<224){let s=t[n++];e[r++]=String.fromCharCode((i&31)<<6|s&63)}else if(i>239&&i<365){let s=t[n++],o=t[n++],c=t[n++],a=((i&7)<<18|(s&63)<<12|(o&63)<<6|c&63)-65536;e[r++]=String.fromCharCode(55296+(a>>10)),e[r++]=String.fromCharCode(56320+(a&1023))}else{let s=t[n++],o=t[n++];e[r++]=String.fromCharCode((i&15)<<12|(s&63)<<6|o&63)}}return e.join("")},N={byteToCharMap_:null,charToByteMap_:null,byteToCharMapWebSafe_:null,charToByteMapWebSafe_:null,ENCODED_VALS_BASE:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",get ENCODED_VALS(){return this.ENCODED_VALS_BASE+"+/="},get ENCODED_VALS_WEBSAFE(){return this.ENCODED_VALS_BASE+"-_."},HAS_NATIVE_SUPPORT:typeof atob=="function",encodeByteArray(t,e){if(!Array.isArray(t))throw Error("encodeByteArray takes an array as a parameter");this.init_();let n=e?this.byteToCharMapWebSafe_:this.byteToCharMap_,r=[];for(let i=0;i<t.length;i+=3){let s=t[i],o=i+1<t.length,c=o?t[i+1]:0,a=i+2<t.length,l=a?t[i+2]:0,E=s>>2,d=(s&3)<<4|c>>4,P=(c&15)<<2|l>>6,x=l&63;a||(x=64,o||(P=64)),r.push(n[E],n[d],n[P],n[x])}return r.join("")},encodeString(t,e){return this.HAS_NATIVE_SUPPORT&&!e?btoa(t):this.encodeByteArray(De(t),e)},decodeString(t,e){return this.HAS_NATIVE_SUPPORT&&!e?atob(t):mt(this.decodeStringToByteArray(t,e))},decodeStringToByteArray(t,e){this.init_();let n=e?this.charToByteMapWebSafe_:this.charToByteMap_,r=[];for(let i=0;i<t.length;){let s=n[t.charAt(i++)],c=i<t.length?n[t.charAt(i)]:0;++i;let l=i<t.length?n[t.charAt(i)]:64;++i;let d=i<t.length?n[t.charAt(i)]:64;if(++i,s==null||c==null||l==null||d==null)throw new Y;let P=s<<2|c>>4;if(r.push(P),l!==64){let x=c<<4&240|l>>2;if(r.push(x),d!==64){let gt=l<<6&192|d;r.push(gt)}}}return r},init_(){if(!this.byteToCharMap_){this.byteToCharMap_={},this.charToByteMap_={},this.byteToCharMapWebSafe_={},this.charToByteMapWebSafe_={};for(let t=0;t<this.ENCODED_VALS.length;t++)this.byteToCharMap_[t]=this.ENCODED_VALS.charAt(t),this.charToByteMap_[this.byteToCharMap_[t]]=t,this.byteToCharMapWebSafe_[t]=this.ENCODED_VALS_WEBSAFE.charAt(t),this.charToByteMapWebSafe_[this.byteToCharMapWebSafe_[t]]=t,t>=this.ENCODED_VALS_BASE.length&&(this.charToByteMap_[this.ENCODED_VALS_WEBSAFE.charAt(t)]=t,this.charToByteMapWebSafe_[this.ENCODED_VALS.charAt(t)]=t)}}},Y=class extends Error{constructor(){super(...arguments),this.name="DecodeBase64StringError"}},bt=function(t){let e=De(t);return N.encodeByteArray(e,!0)},Q=function(t){return bt(t).replace(/\./g,"")},Ie=function(t){try{return N.decodeString(t,!0)}catch(e){console.error("base64Decode failed: ",e)}return null};function Z(){if(typeof self<"u")return self;if(typeof window<"u")return window;if(typeof global<"u")return global;throw new Error("Unable to locate global object.")}var Et=()=>Z().__FIREBASE_DEFAULTS__,_t=()=>{if(typeof process>"u"||typeof process.env>"u")return;let t=process.env.__FIREBASE_DEFAULTS__;if(t)return JSON.parse(t)},wt=()=>{if(typeof document>"u")return;let t;try{t=document.cookie.match(/__FIREBASE_DEFAULTS__=([^;]+)/)}catch{return}let e=t&&Ie(t[1]);return e&&JSON.parse(e)},yt=()=>{try{return ve()||Et()||_t()||wt()}catch(t){console.info(`Unable to get __FIREBASE_DEFAULTS__ due to: ${t}`);return}};var ee=()=>yt()?.config;var p=class{constructor(){this.reject=()=>{},this.resolve=()=>{},this.promise=new Promise((e,n)=>{this.resolve=e,this.reject=n})}wrapCallback(e){return(n,r)=>{n?this.reject(n):this.resolve(r),typeof e=="function"&&(this.promise.catch(()=>{}),e.length===1?e(n):e(n,r))}}};function S(){try{return typeof indexedDB=="object"}catch{return!1}}function Re(){return new Promise((t,e)=>{try{let n=!0,r="validate-browser-context-for-indexeddb-analytics-module",i=self.indexedDB.open(r);i.onsuccess=()=>{i.result.close(),n||self.indexedDB.deleteDatabase(r),t(!0)},i.onupgradeneeded=()=>{n=!1},i.onerror=()=>{e(i.error?.message||"")}}catch(n){e(n)}})}var At="FirebaseError",y=class t extends Error{constructor(e,n,r){super(n),this.code=e,this.customData=r,this.name=At,Object.setPrototypeOf(this,t.prototype),Error.captureStackTrace&&Error.captureStackTrace(this,A.prototype.create)}},A=class{constructor(e,n,r){this.service=e,this.serviceName=n,this.errors=r}create(e,...n){let r=n[0]||{},i=`${this.service}/${e}`,s=this.errors[e],o=s?Ct(s,r):"Error",c=`${this.serviceName}: ${o} (${i}).`;return new y(i,c,r)}};function Ct(t,e){try{let n=0,r="";for(;n<t.length;){let i=t.indexOf("{$",n);if(i===-1){r+=t.substring(n);break}let s=t.indexOf("}",i+2);if(s===-1){r+=t.substring(n);break}let o=t.substring(i+2,s),c=e[o];r+=t.substring(n,i)+(c!=null?String(c):`<${o}?>`),n=s+1}return r}catch{return t}}function B(t,e){if(t===e)return!0;let n=Object.keys(t),r=Object.keys(e);for(let i of n){if(!r.includes(i))return!1;let s=t[i],o=e[i];if(Se(s)&&Se(o)){if(!B(s,o))return!1}else if(s!==o)return!1}for(let i of r)if(!n.includes(i))return!1;return!0}function Se(t){return t!==null&&typeof t=="object"}var Tt=1e3,kt=2,vt=14400*1e3,St=.5;function Oe(t,e=Tt,n=kt){let r=e*Math.pow(n,t),i=Math.round(St*r*(Math.random()-.5)*2);return Math.min(vt,r+i)}function Pe(t){return t&&t._delegate?t._delegate:t}var g=class{constructor(e,n,r){this.name=e,this.instanceFactory=n,this.type=r,this.multipleInstances=!1,this.serviceProps={},this.instantiationMode="LAZY",this.onInstanceCreated=null}setInstantiationMode(e){return this.instantiationMode=e,this}setMultipleInstances(e){return this.multipleInstances=e,this}setServiceProps(e){return this.serviceProps=e,this}setInstanceCreatedCallback(e){return this.onInstanceCreated=e,this}};var C="[DEFAULT]";var te=class{constructor(e,n){this.name=e,this.container=n,this.component=null,this.instances=new Map,this.instancesDeferred=new Map,this.instancesOptions=new Map,this.onInitCallbacks=new Map}get(e){let n=this.normalizeInstanceIdentifier(e);if(!this.instancesDeferred.has(n)){let r=new p;if(this.instancesDeferred.set(n,r),this.isInitialized(n)||this.shouldAutoInitialize())try{let i=this.getOrInitializeService({instanceIdentifier:n});i&&r.resolve(i)}catch{}}return this.instancesDeferred.get(n).promise}getImmediate(e){let n=this.normalizeInstanceIdentifier(e?.identifier),r=e?.optional??!1;if(this.isInitialized(n)||this.shouldAutoInitialize())try{return this.getOrInitializeService({instanceIdentifier:n})}catch(i){if(r)return null;throw i}else{if(r)return null;throw Error(`Service ${this.name} is not available`)}}getComponent(){return this.component}setComponent(e){if(e.name!==this.name)throw Error(`Mismatching Component ${e.name} for Provider ${this.name}.`);if(this.component)throw Error(`Component for ${this.name} has already been provided`);if(this.component=e,!!this.shouldAutoInitialize()){if(It(e))try{this.getOrInitializeService({instanceIdentifier:C})}catch{}for(let[n,r]of this.instancesDeferred.entries()){let i=this.normalizeInstanceIdentifier(n);try{let s=this.getOrInitializeService({instanceIdentifier:i});r.resolve(s)}catch{}}}}clearInstance(e=C){this.instancesDeferred.delete(e),this.instancesOptions.delete(e),this.instances.delete(e)}async delete(){let e=Array.from(this.instances.values());await Promise.all([...e.filter(n=>"INTERNAL"in n).map(n=>n.INTERNAL.delete()),...e.filter(n=>"_delete"in n).map(n=>n._delete())])}isComponentSet(){return this.component!=null}isInitialized(e=C){return this.instances.has(e)}getOptions(e=C){return this.instancesOptions.get(e)||{}}initialize(e={}){let{options:n={}}=e,r=this.normalizeInstanceIdentifier(e.instanceIdentifier);if(this.isInitialized(r))throw Error(`${this.name}(${r}) has already been initialized`);if(!this.isComponentSet())throw Error(`Component ${this.name} has not been registered yet`);let i=this.getOrInitializeService({instanceIdentifier:r,options:n});for(let[s,o]of this.instancesDeferred.entries()){let c=this.normalizeInstanceIdentifier(s);r===c&&o.resolve(i)}return i}onInit(e,n){let r=this.normalizeInstanceIdentifier(n),i=this.onInitCallbacks.get(r)??new Set;i.add(e),this.onInitCallbacks.set(r,i);let s=this.instances.get(r);return s&&e(s,r),()=>{i.delete(e)}}invokeOnInitCallbacks(e,n){let r=this.onInitCallbacks.get(n);if(r)for(let i of r)try{i(e,n)}catch{}}getOrInitializeService({instanceIdentifier:e,options:n={}}){let r=this.instances.get(e);if(!r&&this.component&&(r=this.component.instanceFactory(this.container,{instanceIdentifier:Dt(e),options:n}),this.instances.set(e,r),this.instancesOptions.set(e,n),this.invokeOnInitCallbacks(r,e),this.component.onInstanceCreated))try{this.component.onInstanceCreated(this.container,e,r)}catch{}return r||null}normalizeInstanceIdentifier(e=C){return this.component?this.component.multipleInstances?e:C:e}shouldAutoInitialize(){return!!this.component&&this.component.instantiationMode!=="EXPLICIT"}};function Dt(t){return t===C?void 0:t}function It(t){return t.instantiationMode==="EAGER"}var M=class{constructor(e){this.name=e,this.providers=new Map}addComponent(e){let n=this.getProvider(e.name);if(n.isComponentSet())throw new Error(`Component ${e.name} has already been registered with ${this.name}`);n.setComponent(e)}addOrOverwriteComponent(e){this.getProvider(e.name).isComponentSet()&&this.providers.delete(e.name),this.addComponent(e)}getProvider(e){if(this.providers.has(e))return this.providers.get(e);let n=new te(e,this);return this.providers.set(e,n),n}getProviders(){return Array.from(this.providers.values())}};var Rt=[],f;(function(t){t[t.DEBUG=0]="DEBUG",t[t.VERBOSE=1]="VERBOSE",t[t.INFO=2]="INFO",t[t.WARN=3]="WARN",t[t.ERROR=4]="ERROR",t[t.SILENT=5]="SILENT"})(f||(f={}));var Ot={debug:f.DEBUG,verbose:f.VERBOSE,info:f.INFO,warn:f.WARN,error:f.ERROR,silent:f.SILENT},Pt=f.INFO,xt={[f.DEBUG]:"log",[f.VERBOSE]:"log",[f.INFO]:"info",[f.WARN]:"warn",[f.ERROR]:"error"},Nt=(t,e,...n)=>{if(e<t.logLevel)return;let r=new Date().toISOString(),i=xt[e];if(i)console[i](`[${r}]  ${t.name}:`,...n);else throw new Error(`Attempted to log a message with an invalid logType (value: ${e})`)},T=class{constructor(e){this.name=e,this._logLevel=Pt,this._logHandler=Nt,this._userLogHandler=null,Rt.push(this)}get logLevel(){return this._logLevel}set logLevel(e){if(!(e in f))throw new TypeError(`Invalid value "${e}" assigned to \`logLevel\``);this._logLevel=e}setLogLevel(e){this._logLevel=typeof e=="string"?Ot[e]:e}get logHandler(){return this._logHandler}set logHandler(e){if(typeof e!="function")throw new TypeError("Value assigned to `logHandler` must be a function");this._logHandler=e}get userLogHandler(){return this._userLogHandler}set userLogHandler(e){this._userLogHandler=e}debug(...e){this._userLogHandler&&this._userLogHandler(this,f.DEBUG,...e),this._logHandler(this,f.DEBUG,...e)}log(...e){this._userLogHandler&&this._userLogHandler(this,f.VERBOSE,...e),this._logHandler(this,f.VERBOSE,...e)}info(...e){this._userLogHandler&&this._userLogHandler(this,f.INFO,...e),this._logHandler(this,f.INFO,...e)}warn(...e){this._userLogHandler&&this._userLogHandler(this,f.WARN,...e),this._logHandler(this,f.WARN,...e)}error(...e){this._userLogHandler&&this._userLogHandler(this,f.ERROR,...e),this._logHandler(this,f.ERROR,...e)}};var Bt=(t,e)=>e.some(n=>t instanceof n),xe,Ne;function Mt(){return xe||(xe=[IDBDatabase,IDBObjectStore,IDBIndex,IDBCursor,IDBTransaction])}function $t(){return Ne||(Ne=[IDBCursor.prototype.advance,IDBCursor.prototype.continue,IDBCursor.prototype.continuePrimaryKey])}var Be=new WeakMap,re=new WeakMap,Me=new WeakMap,ne=new WeakMap,se=new WeakMap;function Lt(t){let e=new Promise((n,r)=>{let i=()=>{t.removeEventListener("success",s),t.removeEventListener("error",o)},s=()=>{n(m(t.result)),i()},o=()=>{r(t.error),i()};t.addEventListener("success",s),t.addEventListener("error",o)});return e.then(n=>{n instanceof IDBCursor&&Be.set(n,t)}).catch(()=>{}),se.set(e,t),e}function Ht(t){if(re.has(t))return;let e=new Promise((n,r)=>{let i=()=>{t.removeEventListener("complete",s),t.removeEventListener("error",o),t.removeEventListener("abort",o)},s=()=>{n(),i()},o=()=>{r(t.error||new DOMException("AbortError","AbortError")),i()};t.addEventListener("complete",s),t.addEventListener("error",o),t.addEventListener("abort",o)});re.set(t,e)}var ie={get(t,e,n){if(t instanceof IDBTransaction){if(e==="done")return re.get(t);if(e==="objectStoreNames")return t.objectStoreNames||Me.get(t);if(e==="store")return n.objectStoreNames[1]?void 0:n.objectStore(n.objectStoreNames[0])}return m(t[e])},set(t,e,n){return t[e]=n,!0},has(t,e){return t instanceof IDBTransaction&&(e==="done"||e==="store")?!0:e in t}};function $e(t){ie=t(ie)}function Ft(t){return t===IDBDatabase.prototype.transaction&&!("objectStoreNames"in IDBTransaction.prototype)?function(e,...n){let r=t.call($(this),e,...n);return Me.set(r,e.sort?e.sort():[e]),m(r)}:$t().includes(t)?function(...e){return t.apply($(this),e),m(Be.get(this))}:function(...e){return m(t.apply($(this),e))}}function zt(t){return typeof t=="function"?Ft(t):(t instanceof IDBTransaction&&Ht(t),Bt(t,Mt())?new Proxy(t,ie):t)}function m(t){if(t instanceof IDBRequest)return Lt(t);if(ne.has(t))return ne.get(t);let e=zt(t);return e!==t&&(ne.set(t,e),se.set(e,t)),e}var $=t=>se.get(t);function He(t,e,{blocked:n,upgrade:r,blocking:i,terminated:s}={}){let o=indexedDB.open(t,e),c=m(o);return r&&o.addEventListener("upgradeneeded",a=>{r(m(o.result),a.oldVersion,a.newVersion,m(o.transaction),a)}),n&&o.addEventListener("blocked",a=>n(a.oldVersion,a.newVersion,a)),c.then(a=>{s&&a.addEventListener("close",()=>s()),i&&a.addEventListener("versionchange",l=>i(l.oldVersion,l.newVersion,l))}).catch(()=>{}),c}var Ut=["get","getKey","getAll","getAllKeys","count"],jt=["put","add","delete","clear"],oe=new Map;function Le(t,e){if(!(t instanceof IDBDatabase&&!(e in t)&&typeof e=="string"))return;if(oe.get(e))return oe.get(e);let n=e.replace(/FromIndex$/,""),r=e!==n,i=jt.includes(n);if(!(n in(r?IDBIndex:IDBObjectStore).prototype)||!(i||Ut.includes(n)))return;let s=async function(o,...c){let a=this.transaction(o,i?"readwrite":"readonly"),l=a.store;return r&&(l=l.index(c.shift())),(await Promise.all([l[n](...c),i&&a.done]))[0]};return oe.set(e,s),s}$e(t=>({...t,get:(e,n,r)=>Le(e,n)||t.get(e,n,r),has:(e,n)=>!!Le(e,n)||t.has(e,n)}));var ce=class{constructor(e){this.container=e}getPlatformInfoString(){return this.container.getProviders().map(n=>{if(Wt(n)){let r=n.getImmediate();return`${r.library}/${r.version}`}else return null}).filter(n=>n).join(" ")}};function Wt(t){return t.getComponent()?.type==="VERSION"}var le="@firebase/app",Fe="0.16.7";var b=new T("@firebase/app"),Vt="@firebase/app-compat",Kt="@firebase/analytics-compat",Gt="@firebase/analytics",qt="@firebase/app-check-compat",Jt="@firebase/app-check",Xt="@firebase/auth",Yt="@firebase/auth-compat",Qt="@firebase/crashlytics",Zt="@firebase/database",en="@firebase/data-connect",tn="@firebase/database-compat",nn="@firebase/functions",rn="@firebase/functions-compat",sn="@firebase/installations",on="@firebase/installations-compat",an="@firebase/messaging",cn="@firebase/messaging-compat",ln="@firebase/performance",fn="@firebase/performance-compat",un="@firebase/remote-config",hn="@firebase/remote-config-compat",dn="@firebase/storage",pn="@firebase/storage-compat",gn="@firebase/firestore",mn="@firebase/ai",bn="@firebase/firestore-compat",En="firebase";var fe="[DEFAULT]",_n={[le]:"fire-core",[Vt]:"fire-core-compat",[Gt]:"fire-analytics",[Kt]:"fire-analytics-compat",[Jt]:"fire-app-check",[qt]:"fire-app-check-compat",[Xt]:"fire-auth",[Yt]:"fire-auth-compat",[Qt]:"fire-cls",[Zt]:"fire-rtdb",[en]:"fire-data-connect",[tn]:"fire-rtdb-compat",[nn]:"fire-fn",[rn]:"fire-fn-compat",[sn]:"fire-iid",[on]:"fire-iid-compat",[an]:"fire-fcm",[cn]:"fire-fcm-compat",[ln]:"fire-perf",[fn]:"fire-perf-compat",[un]:"fire-rc",[hn]:"fire-rc-compat",[dn]:"fire-gcs",[pn]:"fire-gcs-compat",[gn]:"fire-fst",[bn]:"fire-fst-compat",[mn]:"fire-vertex","fire-js":"fire-js",[En]:"fire-js-all"};var H=new Map,wn=new Map,I=new Map;function ze(t,e){try{t.container.addComponent(e)}catch(n){b.debug(`Component ${e.name} failed to register with FirebaseApp ${t.name}`,n)}}function k(t){let e=t.name;if(I.has(e))return b.debug(`There were multiple attempts to register component ${e}.`),!1;I.set(e,t);for(let n of H.values())ze(n,t);for(let n of wn.values())ze(n,t);return!0}function F(t,e){let n=t.container.getProvider("heartbeat").getImmediate({optional:!0});return n&&n.triggerHeartbeat(),t.container.getProvider(e)}var yn={"no-app":"No Firebase App '{$appName}' has been created - call initializeApp() first","bad-app-name":"Illegal App name: '{$appName}'","duplicate-app":"Firebase App named '{$appName}' already exists with different {$mismatchedParam}. Existing: '{$oldValue}'. New: '{$newValue}'.","app-deleted":"Firebase App named '{$appName}' already deleted","server-app-deleted":"Firebase Server App has been deleted","no-options":"Need to provide options, when not being deployed to hosting via source.","invalid-app-argument":"firebase.{$appName}() takes either no argument or a Firebase App instance.","invalid-log-argument":"First argument to `onLog` must be null or a function.","idb-open":"Error thrown when opening IndexedDB. Original error: {$originalErrorMessage}.","idb-get":"Error thrown when reading from IndexedDB. Original error: {$originalErrorMessage}.","idb-set":"Error thrown when writing to IndexedDB. Original error: {$originalErrorMessage}.","idb-delete":"Error thrown when deleting from IndexedDB. Original error: {$originalErrorMessage}.","finalization-registry-not-supported":"FirebaseServerApp deleteOnDeref field defined but the JS runtime does not support FinalizationRegistry.","invalid-server-app-environment":"FirebaseServerApp is not for use in browser environments."},_=new A("app","Firebase",yn);var ue=class{constructor(e,n,r){this._isDeleted=!1,this._options={...e},this._config={...n},this._name=n.name,this._automaticDataCollectionEnabled=n.automaticDataCollectionEnabled,this._container=r,this.container.addComponent(new g("app",()=>this,"PUBLIC"))}get automaticDataCollectionEnabled(){return this.checkDestroyed(),this._automaticDataCollectionEnabled}set automaticDataCollectionEnabled(e){this.checkDestroyed(),this._automaticDataCollectionEnabled=e}get name(){return this.checkDestroyed(),this._name}get options(){return this.checkDestroyed(),this._options}get config(){return this.checkDestroyed(),this._config}get container(){return this._container}get isDeleted(){return this._isDeleted}set isDeleted(e){this._isDeleted=e}checkDestroyed(){if(this.isDeleted)throw _.create("app-deleted",{appName:this._name})}};function An(t,e={}){let n=t;typeof e!="object"&&(e={name:e});let r={name:fe,automaticDataCollectionEnabled:!0,...e},i=r.name;if(typeof i!="string"||!i)throw _.create("bad-app-name",{appName:String(i)});if(n||(n=ee()),!n)throw _.create("no-options");let s=H.get(i);if(s)if(B(n,s.options)){if(B(r,s.config))return s;throw _.create("duplicate-app",{appName:i,mismatchedParam:"config",oldValue:JSON.stringify(s.config),newValue:JSON.stringify(r)})}else throw _.create("duplicate-app",{appName:i,mismatchedParam:"options",oldValue:JSON.stringify(s.options),newValue:JSON.stringify(n)});let o=new M(i);for(let a of I.values())o.addComponent(a);let c=new ue(n,r,o);return H.set(i,c),c}function Ve(t=fe){let e=H.get(t);if(!e&&t===fe&&ee())return An();if(!e)throw _.create("no-app",{appName:t});return e}function D(t,e,n){let r=_n[t]??t;n&&(r+=`-${n}`);let i=r.match(/\s|\//),s=e.match(/\s|\//);if(i||s){let o=[`Unable to register library "${r}" with version "${e}":`];i&&o.push(`library name "${r}" contains illegal characters (whitespace or "/")`),i&&s&&o.push("and"),s&&o.push(`version name "${e}" contains illegal characters (whitespace or "/")`),b.warn(o.join(" "));return}k(new g(`${r}-version`,()=>({library:r,version:e}),"VERSION"))}var Cn="firebase-heartbeat-database",Tn=1,R="firebase-heartbeat-store",ae=null;function Ke(){return ae||(ae=He(Cn,Tn,{upgrade:(t,e)=>{switch(e){case 0:try{t.createObjectStore(R)}catch(n){console.warn(n)}}}}).catch(t=>{throw _.create("idb-open",{originalErrorMessage:t.message})})),ae}async function kn(t){try{let n=(await Ke()).transaction(R),r=await n.objectStore(R).get(Ge(t));return await n.done,r}catch(e){if(e instanceof y)b.warn(e.message);else{let n=_.create("idb-get",{originalErrorMessage:e?.message});b.warn(n.message)}}}async function Ue(t,e){try{let r=(await Ke()).transaction(R,"readwrite");await r.objectStore(R).put(e,Ge(t)),await r.done}catch(n){if(n instanceof y)b.warn(n.message);else{let r=_.create("idb-set",{originalErrorMessage:n?.message});b.warn(r.message)}}}function Ge(t){return`${t.name}!${t.options.appId}`}var vn=1024,Sn=30,he=class{constructor(e){this.container=e,this._heartbeatsCache=null;let n=this.container.getProvider("app").getImmediate();this._storage=new de(n),this._heartbeatsCachePromise=this._storage.read().then(r=>(this._heartbeatsCache=r,r))}async triggerHeartbeat(){try{let n=this.container.getProvider("platform-logger").getImmediate().getPlatformInfoString(),r=je();if(this._heartbeatsCache?.heartbeats==null&&(this._heartbeatsCache=await this._heartbeatsCachePromise,this._heartbeatsCache?.heartbeats==null)||this._heartbeatsCache.lastSentHeartbeatDate===r||this._heartbeatsCache.heartbeats.some(i=>i.date===r))return;if(this._heartbeatsCache.heartbeats.push({date:r,agent:n}),this._heartbeatsCache.heartbeats.length>Sn){let i=In(this._heartbeatsCache.heartbeats);this._heartbeatsCache.heartbeats.splice(i,1)}return this._storage.overwrite(this._heartbeatsCache)}catch(e){b.warn(e)}}async getHeartbeatsHeader(){try{if(this._heartbeatsCache===null&&await this._heartbeatsCachePromise,this._heartbeatsCache?.heartbeats==null||this._heartbeatsCache.heartbeats.length===0)return"";let e=je(),{heartbeatsToSend:n,unsentEntries:r}=Dn(this._heartbeatsCache.heartbeats),i=Q(JSON.stringify({version:2,heartbeats:n}));return this._heartbeatsCache.lastSentHeartbeatDate=e,r.length>0?(this._heartbeatsCache.heartbeats=r,await this._storage.overwrite(this._heartbeatsCache)):(this._heartbeatsCache.heartbeats=[],this._storage.overwrite(this._heartbeatsCache)),i}catch(e){return b.warn(e),""}}};function je(){return new Date().toISOString().substring(0,10)}function Dn(t,e=vn){let n=[],r=t.slice();for(let i of t){let s=n.find(o=>o.agent===i.agent);if(s){if(s.dates.push(i.date),We(n)>e){s.dates.pop();break}}else if(n.push({agent:i.agent,dates:[i.date]}),We(n)>e){n.pop();break}r=r.slice(1)}return{heartbeatsToSend:n,unsentEntries:r}}var de=class{constructor(e){this.app=e,this._canUseIndexedDBPromise=this.runIndexedDBEnvironmentCheck()}async runIndexedDBEnvironmentCheck(){return S()?Re().then(()=>!0).catch(()=>!1):!1}async read(){if(await this._canUseIndexedDBPromise){let n=await kn(this.app);return n?.heartbeats?n:{heartbeats:[]}}else return{heartbeats:[]}}async overwrite(e){if(await this._canUseIndexedDBPromise){let r=await this.read();return Ue(this.app,{lastSentHeartbeatDate:e.lastSentHeartbeatDate??r.lastSentHeartbeatDate,heartbeats:e.heartbeats})}else return}async add(e){if(await this._canUseIndexedDBPromise){let r=await this.read();return Ue(this.app,{lastSentHeartbeatDate:e.lastSentHeartbeatDate??r.lastSentHeartbeatDate,heartbeats:[...r.heartbeats,...e.heartbeats]})}else return}};function We(t){return Q(JSON.stringify({version:2,heartbeats:t})).length}function In(t){if(t.length===0)return-1;let e=0,n=t[0].date;for(let r=1;r<t.length;r++)t[r].date<n&&(n=t[r].date,e=r);return e}function Rn(t){k(new g("platform-logger",e=>new ce(e),"PRIVATE")),k(new g("heartbeat",e=>new he(e),"PRIVATE")),D(le,Fe,t),D(le,Fe,"esm2020"),D("fire-js","")}var pe="firebase-js-sdk-policy",On=["https://www.googletagmanager.com/gtag/js","https://apis.google.com/js/api.js","https://www.google.com/recaptcha/api.js","https://www.google.com/recaptcha/enterprise.js"],L,qe=!1;function Je(t){if(!On.some(n=>t.startsWith(n)&&(t.length===n.length||t.charAt(n.length)==="?")))throw new TypeError(`Firebase: Refusing to load untrusted script URL: ${t}`);return t}function Pn(){if(L===void 0){L=null;let t=typeof window<"u"?window.trustedTypes:void 0;if(t?.createPolicy)try{L=t.createPolicy(pe,{createScriptURL:Je})}catch{qe=!0}}return L}function ge(t,e){Je(e);let n=Pn();if(n){t.src=n.createScriptURL(e);return}try{t.src=e}catch(r){throw qe&&b.error(`Unable to load ${e} because this page requires Trusted Types for scripts but does not allow the "${pe}" Trusted Types policy. To fix this, add "${pe}" to the trusted-types directive of the page's Content-Security-Policy.`),r}}Rn("");var Ee=new Map,Ze={activated:!1,tokenObservers:[]},xn={initialized:!1,enabled:!1};function u(t){return Ee.get(t)||{...Ze}}function Nn(t,e){return Ee.set(t,e),Ee.get(t)}function q(){return xn}var ye="https://content-firebaseappcheck.googleapis.com/v1",Bn="exchangeRecaptchaV3Token",Mn="exchangeRecaptchaEnterpriseToken",$n="exchangeDebugToken",Xe={RETRIAL_MIN_WAIT:30*1e3,RETRIAL_MAX_WAIT:960*1e3},Ln=1440*60*1e3;var _e=class{constructor(e,n,r,i,s){if(this.operation=e,this.retryPolicy=n,this.getWaitDuration=r,this.lowerBound=i,this.upperBound=s,this.pending=null,this.nextErrorWaitInterval=i,i>s)throw new Error("Proactive refresh lower bound greater than upper bound!")}start(){this.nextErrorWaitInterval=this.lowerBound,this.process(!0).catch(()=>{})}stop(){this.pending&&(this.pending.reject("cancelled"),this.pending=null)}isRunning(){return!!this.pending}async process(e){this.stop();try{this.pending=new p,this.pending.promise.catch(n=>{}),await Hn(this.getNextRun(e)),this.pending.resolve(),await this.pending.promise,this.pending=new p,this.pending.promise.catch(n=>{}),await this.operation(),this.pending.resolve(),await this.pending.promise,this.process(!0).catch(()=>{})}catch(n){this.retryPolicy(n)?this.process(!1).catch(()=>{}):this.stop()}}getNextRun(e){if(e)return this.nextErrorWaitInterval=this.lowerBound,this.getWaitDuration();{let n=this.nextErrorWaitInterval;return this.nextErrorWaitInterval*=2,this.nextErrorWaitInterval>this.upperBound&&(this.nextErrorWaitInterval=this.upperBound),n}}};function Hn(t){return new Promise(e=>{setTimeout(e,t)})}var Fn={"already-initialized":"You have already called initializeAppCheck() for FirebaseApp {$appName} with different options. To avoid this error, call initializeAppCheck() with the same options as when it was originally called. This will return the already initialized instance.","use-before-activation":"App Check is being used before initializeAppCheck() is called for FirebaseApp {$appName}. Call initializeAppCheck() before instantiating other Firebase services.","fetch-network-error":"Fetch failed to connect to a network. Check Internet connection. Original error: {$originalErrorMessage}.","fetch-parse-error":"Fetch client could not parse response. Original error: {$originalErrorMessage}.","fetch-status-error":"Fetch server returned an HTTP error status. HTTP status: {$httpStatus}.","storage-open":"Error thrown when opening storage. Original error: {$originalErrorMessage}.","storage-get":"Error thrown when reading from storage. Original error: {$originalErrorMessage}.","storage-set":"Error thrown when writing to storage. Original error: {$originalErrorMessage}.","recaptcha-error":"ReCAPTCHA error.","initial-throttle":"{$httpStatus} error. Attempts allowed again after {$time}",throttled:"Requests throttled due to previous {$httpStatus} error. Attempts allowed again after {$time}"},h=new A("appCheck","AppCheck",Fn);function j(t=!1){return t?self.grecaptcha?.enterprise:self.grecaptcha}function Ae(t){if(!u(t).activated)throw h.create("use-before-activation",{appName:t.name})}function Ce(t){let e=Math.round(t/1e3),n=Math.floor(e/(3600*24)),r=Math.floor((e-n*3600*24)/3600),i=Math.floor((e-n*3600*24-r*3600)/60),s=e-n*3600*24-r*3600-i*60,o="";return n&&(o+=z(n)+"d:"),r&&(o+=z(r)+"h:"),o+=z(i)+"m:"+z(s)+"s",o}function z(t){return t===0?"00":t>=10?t.toString():"0"+t}async function J({url:t,body:e},n){let r={"Content-Type":"application/json"},i=n.getImmediate({optional:!0});if(i){let d=await i.getHeartbeatsHeader();d&&(r["X-Firebase-Client"]=d)}let s={method:"POST",body:JSON.stringify(e),headers:r},o;try{o=await fetch(t,s)}catch(d){throw h.create("fetch-network-error",{originalErrorMessage:d?.message})}if(o.status!==200)throw h.create("fetch-status-error",{httpStatus:o.status});let c;try{c=await o.json()}catch(d){throw h.create("fetch-parse-error",{originalErrorMessage:d?.message})}let a=c.ttl.match(/^([\d.]+)(s)$/);if(!a||!a[2]||isNaN(Number(a[1])))throw h.create("fetch-parse-error",{originalErrorMessage:`ttl field (timeToLive) is not in standard Protobuf Duration format: ${c.ttl}`});let l=Number(a[1])*1e3,E=Date.now();return{token:c.token,expireTimeMillis:E+l,issuedAtTimeMillis:E}}function zn(t,e){let{projectId:n,appId:r,apiKey:i}=t.options;return{url:`${ye}/projects/${n}/apps/${r}:${Bn}?key=${i}`,body:{recaptcha_v3_token:e}}}function Un(t,e){let{projectId:n,appId:r,apiKey:i}=t.options;return{url:`${ye}/projects/${n}/apps/${r}:${Mn}?key=${i}`,body:{recaptcha_enterprise_token:e}}}function et(t,e){let{projectId:n,appId:r,apiKey:i}=t.options;return{url:`${ye}/projects/${n}/apps/${r}:${$n}?key=${i}`,body:{debug_token:e}}}var jn="firebase-app-check-database",Wn=1,O="firebase-app-check-store",tt="debug-token",U=null;function nt(){return U||(U=new Promise((t,e)=>{try{let n=indexedDB.open(jn,Wn);n.onsuccess=r=>{t(r.target.result)},n.onerror=r=>{e(h.create("storage-open",{originalErrorMessage:r.target.error?.message}))},n.onupgradeneeded=r=>{let i=r.target.result;switch(r.oldVersion){case 0:i.createObjectStore(O,{keyPath:"compositeKey"})}}}catch(n){e(h.create("storage-open",{originalErrorMessage:n?.message}))}}),U)}function Vn(t){return it(st(t))}function Kn(t,e){return rt(st(t),e)}function Gn(t){return rt(tt,t)}function qn(){return it(tt)}async function rt(t,e){let r=(await nt()).transaction(O,"readwrite"),s=r.objectStore(O).put({compositeKey:t,value:e});return new Promise((o,c)=>{s.onsuccess=a=>{o()},r.onerror=a=>{c(h.create("storage-set",{originalErrorMessage:a.target.error?.message}))}})}async function it(t){let n=(await nt()).transaction(O,"readonly"),i=n.objectStore(O).get(t);return new Promise((s,o)=>{i.onsuccess=c=>{let a=c.target.result;s(a?a.value:void 0)},n.onerror=c=>{o(h.create("storage-get",{originalErrorMessage:c.target.error?.message}))}})}function st(t){return`${t.options.appId}-${t.name}`}var w=new T("@firebase/app-check");async function Jn(t){if(S()){let e;try{e=await Vn(t)}catch(n){w.warn(`Failed to read token from IndexedDB. Error: ${n}`)}return e}}function me(t,e){return S()?Kn(t,e).catch(n=>{w.warn(`Failed to write token to IndexedDB. Error: ${n}`)}):Promise.resolve()}async function Xn(t){let e;try{e=await qn()}catch{}if(e)return e;{let n=crypto.randomUUID(),r=`To use this token for app debugging, register it with your project.

Firebase App Check debug token: ${n}

`,i=t?.options.appId,s=t?.options.projectId;return s&&i?r+=`You can do so in the Firebase Console:
https://console.firebase.google.com/project/${s}/appcheck/apps?selectedAppId=${i}

Or using the Firebase CLI:
firebase appcheck:debugtokens:create ${n} --project ${s} --app ${i}

`:r+=`You will need to add it to your app's App Check settings in the Firebase Console for it to work.

`,r+=`Note: To keep your project secure, please revoke and delete this token using the
Firebase Console or the CLI (\`firebase appcheck:debugtokens:delete\`) when you finish debugging.

Warning: This debug token is a secret and should not be shared or uploaded to source code.

Debug Token Guide: https://firebase.google.com/docs/app-check/web/debug-provider
Firebase CLI install instructions: https://firebase.google.com/docs/cli
`,console.log(r),Gn(n).catch(o=>w.warn(`Failed to persist debug token to IndexedDB. Error: ${o}`)),n}}function Te(){return q().enabled}async function ke(){let t=q();if(t.enabled&&t.token)return t.token.promise;throw Error(`
            Can't get debug token in production mode.
        `)}function Yn(t){let e=Z(),n=q();if(n.initialized=!0,typeof e.FIREBASE_APPCHECK_DEBUG_TOKEN!="string"&&e.FIREBASE_APPCHECK_DEBUG_TOKEN!==!0)return;n.enabled=!0;let r=new p;n.token=r,typeof e.FIREBASE_APPCHECK_DEBUG_TOKEN=="string"?r.resolve(e.FIREBASE_APPCHECK_DEBUG_TOKEN):r.resolve(Xn(t))}var Qn={error:"UNKNOWN_ERROR"};function Zn(t){return N.encodeString(JSON.stringify(t),!1)}async function W(t,e=!1,n=!1){let r=t.app;Ae(r);let i=u(r),s=i.token,o;if(s&&!v(s)&&(i.token=void 0,s=void 0),!s){let l=await i.cachedTokenPromise;l&&(v(l)?s=l:await me(r,void 0))}if(!e&&s&&v(s))return{token:s.token};let c=!1;if(Te())try{let l=await ke();i.exchangeTokenPromise||(i.exchangeTokenPromise=J(et(r,l),t.heartbeatServiceProvider).finally(()=>{i.exchangeTokenPromise=void 0}),c=!0);let E=await i.exchangeTokenPromise;return await me(r,E),i.token=E,{token:E.token}}catch(l){return l.code==="appCheck/throttled"||l.code==="appCheck/initial-throttle"?w.warn(l.message):n&&w.error(l),be(l)}try{i.exchangeTokenPromise||(i.exchangeTokenPromise=i.provider.getToken().finally(()=>{i.exchangeTokenPromise=void 0}),c=!0),s=await u(r).exchangeTokenPromise}catch(l){l.code==="appCheck/throttled"||l.code==="appCheck/initial-throttle"?w.warn(l.message):n&&w.error(l),o=l}let a;return s?o?v(s)?a={token:s.token,internalError:o}:a=be(o):(a={token:s.token},i.token=s,await me(r,s)):a=be(o),c&&ct(r,a),a}async function er(t){let e=t.app;Ae(e);let{provider:n}=u(e);if(Te()){let r=await ke(),i=et(e,r);i.body.limited_use=!0;let{token:s}=await J(i,t.heartbeatServiceProvider);return{token:s}}else{let{token:r}=await n.getToken(!0);return{token:r}}}function ot(t,e,n,r){let{app:i}=t,s=u(i),o={next:n,error:r,type:e};if(s.tokenObservers=[...s.tokenObservers,o],s.token&&v(s.token)){let c=s.token;Promise.resolve().then(()=>{n({token:c.token}),Ye(t)}).catch(()=>{})}s.cachedTokenPromise.then(()=>Ye(t))}function at(t,e){let n=u(t),r=n.tokenObservers.filter(i=>i.next!==e);r.length===0&&n.tokenRefresher&&n.tokenRefresher.isRunning()&&n.tokenRefresher.stop(),n.tokenObservers=r}function Ye(t){let{app:e}=t,n=u(e),r=n.tokenRefresher;r||(r=tr(t),n.tokenRefresher=r),!r.isRunning()&&n.isTokenAutoRefreshEnabled&&r.start()}function tr(t){let{app:e}=t;return new _e(async()=>{let n=u(e),r;if(n.token?r=await W(t,!0):r=await W(t),r.error)throw r.error;if(r.internalError)throw r.internalError},()=>!0,()=>{let n=u(e);if(n.token){let r=n.token.issuedAtTimeMillis+(n.token.expireTimeMillis-n.token.issuedAtTimeMillis)*.5+3e5,i=n.token.expireTimeMillis-300*1e3;return r=Math.min(r,i),Math.max(0,r-Date.now())}else return 0},Xe.RETRIAL_MIN_WAIT,Xe.RETRIAL_MAX_WAIT)}function ct(t,e){let n=u(t).tokenObservers;for(let r of n)try{r.type==="EXTERNAL"&&e.error!=null?r.error(e.error):r.next(e)}catch{}}function v(t){return t.expireTimeMillis-Date.now()>0}function be(t){return{token:Zn(Qn),error:t}}var we=class{constructor(e,n){this.app=e,this.heartbeatServiceProvider=n}_delete(){let{tokenObservers:e}=u(this.app);for(let n of e)at(this.app,n.next);return Promise.resolve()}};function nr(t,e){return new we(t,e)}function rr(t){return{getToken:e=>W(t,e),getLimitedUseToken:()=>er(t),addTokenListener:e=>ot(t,"INTERNAL",e),removeTokenListener:e=>at(t.app,e)}}var ir="@firebase/app-check",sr="0.13.2";var or="https://www.google.com/recaptcha/api.js",ar="https://www.google.com/recaptcha/enterprise.js";function cr(t,e){let n=new p,r=u(t);r.reCAPTCHAState={initialized:n};let i=lt(t),s=j(!1);return s?V(t,e,s,i,n):ur(()=>{let o=j(!1);if(!o)throw new Error("no recaptcha");V(t,e,o,i,n)}),n.promise}function lr(t,e){let n=new p,r=u(t);r.reCAPTCHAState={initialized:n};let i=lt(t),s=j(!0);return s?V(t,e,s,i,n):hr(()=>{let o=j(!0);if(!o)throw new Error("no recaptcha");V(t,e,o,i,n)}),n.promise}function V(t,e,n,r,i){n.ready(()=>{fr(t,e,n,r),i.resolve(n)})}function lt(t){let e=`fire_app_check_${t.name}`,n=document.createElement("div");return n.id=e,n.style.display="none",document.body.appendChild(n),e}async function ft(t){Ae(t);let n=await u(t).reCAPTCHAState.initialized.promise;return new Promise((r,i)=>{let s=u(t).reCAPTCHAState;n.ready(()=>{r(n.execute(s.widgetId,{action:"fire_app_check"}))})})}function fr(t,e,n,r){let i=n.render(r,{sitekey:e,size:"invisible",callback:()=>{u(t).reCAPTCHAState.succeeded=!0},"error-callback":()=>{u(t).reCAPTCHAState.succeeded=!1}}),s=u(t);s.reCAPTCHAState={...s.reCAPTCHAState,widgetId:i}}function ur(t){let e=document.createElement("script");ge(e,or),e.onload=t,document.head.appendChild(e)}function hr(t){let e=document.createElement("script");ge(e,ar+"?render=explicit"),e.onload=t,document.head.appendChild(e)}var K=class t{constructor(e){this._siteKey=e,this._throttleData=null}async getToken(e=!1){ht(this._throttleData);let n=await ft(this._app).catch(i=>{throw h.create("recaptcha-error")});if(!u(this._app).reCAPTCHAState?.succeeded)throw h.create("recaptcha-error");let r;try{let i=zn(this._app,n);e&&(i.body.limited_use=!0),r=await J(i,this._heartbeatServiceProvider)}catch(i){throw i.code?.includes("fetch-status-error")?(this._throttleData=ut(Number(i.customData?.httpStatus),this._throttleData),h.create("initial-throttle",{time:Ce(this._throttleData.allowRequestsAfter-Date.now()),httpStatus:this._throttleData.httpStatus})):i}return this._throttleData=null,r}initialize(e){this._app=e,this._heartbeatServiceProvider=F(e,"heartbeat"),cr(e,this._siteKey).catch(()=>{})}isEqual(e){return e instanceof t?this._siteKey===e._siteKey:!1}},G=class t{constructor(e){this._siteKey=e,this._throttleData=null}async getToken(e=!1){ht(this._throttleData);let n=await ft(this._app).catch(i=>{throw h.create("recaptcha-error")});if(!u(this._app).reCAPTCHAState?.succeeded)throw h.create("recaptcha-error");let r;try{let i=Un(this._app,n);e&&(i.body.limited_use=!0),r=await J(i,this._heartbeatServiceProvider)}catch(i){throw i.code?.includes("fetch-status-error")?(this._throttleData=ut(Number(i.customData?.httpStatus),this._throttleData),h.create("initial-throttle",{time:Ce(this._throttleData.allowRequestsAfter-Date.now()),httpStatus:this._throttleData.httpStatus})):i}return this._throttleData=null,r}initialize(e){this._app=e,this._heartbeatServiceProvider=F(e,"heartbeat"),lr(e,this._siteKey).catch(()=>{})}isEqual(e){return e instanceof t?this._siteKey===e._siteKey:!1}};function ut(t,e){if(t===404||t===403)return{backoffCount:1,allowRequestsAfter:Date.now()+Ln,httpStatus:t};{let n=e?e.backoffCount:0,r=Oe(n,1e3,2);return{backoffCount:n+1,allowRequestsAfter:Date.now()+r,httpStatus:t}}}function ht(t){if(t&&Date.now()-t.allowRequestsAfter<=0)throw h.create("throttled",{time:Ce(t.allowRequestsAfter-Date.now()),httpStatus:t.httpStatus})}function dt(t=Ve(),e){t=Pe(t);let n=F(t,"app-check");if(q().initialized||Yn(t),Te()&&ke().then(i=>{console.log(`Firebase App Check debug token: ${i}`)}),n.isInitialized()){let i=n.getImmediate(),s=n.getOptions();if(s&&!!s.isTokenAutoRefreshEnabled==!!e.isTokenAutoRefreshEnabled&&s.provider?.isEqual(e.provider))return i;throw h.create("already-initialized",{appName:t.name})}let r=n.initialize({options:e});return dr(t,e.provider,e.isTokenAutoRefreshEnabled),u(t).isTokenAutoRefreshEnabled&&ot(r,"INTERNAL",()=>{}),r}function dr(t,e,n=!1){let r=Nn(t,{...Ze});r.activated=!0,r.provider=e,r.cachedTokenPromise=Jn(t).then(i=>(i&&v(i)&&(r.token=i,ct(t,{token:i.token})),i)),r.isTokenAutoRefreshEnabled=n&&t.automaticDataCollectionEnabled,!t.automaticDataCollectionEnabled&&n&&w.warn("`isTokenAutoRefreshEnabled` is true but `automaticDataCollectionEnabled` was set to false during `initializeApp()`. This blocks automatic token refresh."),r.provider.initialize(t)}async function pt(t,e){let n=await W(t,e);if(n.error)throw n.error;if(n.internalError)throw n.internalError;return{token:n.token}}var pr="app-check",Qe="app-check-internal";function gr(){k(new g(pr,t=>{let e=t.getProvider("app").getImmediate(),n=t.getProvider("heartbeat");return nr(e,n)},"PUBLIC").setInstantiationMode("EXPLICIT").setInstanceCreatedCallback((t,e,n)=>{t.getProvider(Qe).initialize()})),k(new g(Qe,t=>{let e=t.getProvider("app-check").getImmediate();return rr(e)},"PUBLIC").setInstantiationMode("EXPLICIT")),D(ir,sr)}gr();var X=window.RG_FIREBASE||{};X.appCheckSiteKey&&(window.RG_APPCHECK=function(t){try{for(let r of["app-check","app-check-internal"]){let i=I.get(r);i&&!t.container.getProvider(r).isComponentSet()&&t.container.addComponent(i)}(location.hostname==="localhost"||location.hostname==="127.0.0.1")&&(self.FIREBASE_APPCHECK_DEBUG_TOKEN=X.appCheckDebugToken||!0);let e=X.appCheckV3?K:G,n=dt(t,{provider:new e(X.appCheckSiteKey),isTokenAutoRefreshEnabled:!0});window.RG_APPCHECK_TOKEN=()=>Promise.race([pt(n,!1).then(r=>r.token),new Promise(r=>setTimeout(r,4e3,""))]).catch(()=>"")}catch(e){console.warn("[app-check]",e)}});})();
/*! Bundled license information:

@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/logger/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2021 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2020 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
  (**
   * @license
   * Copyright 2021 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2025 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
  (**
   * @license
   * Copyright 2025 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/component/dist/esm/index.esm.js:
@firebase/app/dist/esm/index.esm.js:
@firebase/app/dist/esm/index.esm.js:
@firebase/app/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/app/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2023 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/app/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2021 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2026 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/app-check/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2020 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2021 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/app-check/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2020 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/app-check/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2021 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
*/
