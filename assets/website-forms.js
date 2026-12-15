// Only the current CRM publication supplies fields. No account cookies,
// draft data or partially completed answers are sent to the reporting API.
(() => {
  "use strict";
  const portal = "https://portal.workwithcolby.com";
  const el = (name, value, attrs = {}) => {
    const node = document.createElement(name);
    if (value) node.textContent = value;
    for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, val);
    return node;
  };
  const storage = (key, value, local = false) => {
    try {
      const store = local ? localStorage : sessionStorage;
      if (value === undefined) return store.getItem(key);
      if (value === null) store.removeItem(key);
      else store.setItem(key, value);
    } catch { /* No storage is required to retry in the current page. */ }
  };
  const unlocked = "wwc-seo-resource-unlocked";
  const audit = document.querySelector("[data-seo-audit-modal]");
  if (audit) {
    let opener;
    const close = () => {
      audit.hidden = true;
      document.body.classList.remove("seo-audit-open");
      opener?.focus();
    };
    document.querySelectorAll("[data-seo-audit-open]").forEach(button => button.addEventListener("click", event => {
      event.preventDefault();
      opener = button;
      audit.hidden = false;
      document.body.classList.add("seo-audit-open");
      (audit.querySelector("form input:not([tabindex='-1'])") || audit.querySelector("button")).focus();
    }));
    audit.querySelectorAll("[data-seo-audit-close]").forEach(b => b.addEventListener("click", close));
    document.addEventListener("keydown", event => {
      if (audit.hidden) return;
      if (event.key === "Escape") { close(); return; }
      if (event.key !== "Tab") return;
      const targets = [...audit.querySelectorAll("button, a[href], input, textarea, select")].filter(e =>
        !e.disabled && e.tabIndex >= 0 && e.getClientRects().length);
      const last = targets.at(-1);
      if (event.shiftKey && document.activeElement === targets[0]) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); targets[0].focus(); }
    });
  }
  document.querySelectorAll("[data-crm-form]").forEach(host => {
    const id = host.dataset.crmForm;
    const endpoint = portal + "/f/" + id + "?site=1&page=" + encodeURIComponent(location.pathname);
    const gate = host.closest("[data-lead-gate]");
    const inAudit = !!host.closest("[data-seo-audit-modal]");
    if (gate && storage(unlocked, undefined, true) === "yes") {
      gate.classList.add("is-unlocked");
      host.hidden = true;
      return;
    }
    const request = async payload => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const response = await fetch(endpoint, {
          credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer",
          redirect: "error", signal: controller.signal,
          ...(payload ? {method: "POST",headers: {"Content-Type":"application/json"},body: JSON.stringify(payload)} : {})
        });
        const result = await response.json();
        if (!response.ok || !result || result.error) {
          const err = new Error();
          if (response.status === 422 || response.status === 429) err.notice = result.error;
          if (response.status === 409) err.notice = "Form updated. Your entries are still here. Open this page in a new tab for the latest questions.";
          throw err;
        }
        return result;
      } finally { clearTimeout(timer); }
    };
    async function load() {
      host.setAttribute("aria-busy","true");
      try {
        const {form,version,design} = await request();
        if (id !== form || !Number.isInteger(version) || !Array.isArray(design?.fields) || !design.fields.length) throw Error();
        render(version,design);
      } catch {
        const retry = el("button","Retry loading form",{type:"button",class:"btn"});
        retry.onclick = () => { retry.disabled = true; load(); };
        host.replaceChildren(el("p","The form couldn’t load. Please try again.",{role:"alert"}),retry);
      } finally { host.removeAttribute("aria-busy"); }
    }
    function render(version, design) {
      const key = "wwc:entry:"+id+":"+version+":"+location.pathname;
      const visit = storage(key) || crypto.randomUUID();
      storage(key, visit);
      const form = el("form","",{class:gate?"lead-form":inAudit?"seo-audit-form":"wwc-inquiry","aria-label":design.title,novalidate:"",method:"post"});
      const steps = [el("div","",{class:"wwc-step"})];
      const prefix = "entry-"+id+"-";
      design.fields.forEach((field,index) => {
        if (field.type === "step") steps.push(el("div","",{class:"wwc-step"}));
        const section = steps.at(-1);
        const name = "q"+index;
        const label = field.label + (field.required && !gate && !inAudit?" *":"");
        if (["heading","step"].includes(field.type)) section.append(el("h3",label));
        else if (field.type === "multiple") {
          const group = el("fieldset","",{"data-required":String(field.required)});
          group.append(el("legend",label));
          field.options.forEach((choice,j) => {
            const item = el("label",choice,{class:"wwc-choice"});
            item.prepend(el("input","",{type:"checkbox",name,value:j}));
            group.append(item);
          });
          section.append(group);
        } else {
          const check = ["checkbox","consent"].includes(field.type);
          const attrs = {id:prefix+name,name,...(field.required?{required:""}:{})};
          const caption = el("label",label,{for:attrs.id,class:check?"wwc-choice":"wwc-caption"});
          let input;
          if (check) input = el("input","",{...attrs,type:"checkbox",value:"yes"});
          else if (field.type === "single") {
            input = el("select","",attrs);
            input.append(el("option",field.placeholder || "Choose an option",{value:""}));
            field.options.forEach((choice,j)=>input.append(el("option",choice,{value:j})));
          } else if (field.type === "textarea") input = el("textarea","",{...attrs,rows:"4",maxlength:3000,placeholder:field.placeholder});
          else {
            const type = field.type === "phone"?"tel":field.type;
            const autocomplete = type === "text" ? (/^(full )?name$/i.test(label.replace(" *",""))?"name":/business name/i.test(label)?"organization":/website/i.test(label)?"url":"off") : type;
            input = el("input","",{...attrs,type,autocomplete,placeholder:field.placeholder,maxlength:inAudit && autocomplete==="name"?120:type==="tel"?30:254});
          }
          if(check){caption.prepend(input);section.append(caption);}
          else if(gate)section.append(caption,input);
          else {caption.classList.add(inAudit?"seo-audit-field":"wwc-field");caption.append(input);section.append(caption);}
        }
        if(field.help)section.append(el("small",field.help));
      });
      const trap=el("input","",{type:"text",tabindex:-1,autocomplete:"off",name:"company-website",class:"wwc-trap","aria-hidden":"true"});
      const status=el("p","",{role:"status","aria-live":"polite",class:gate?"lead-form-status":inAudit?"seo-audit-status":"wwc-status"});
      const back=el("button","Back",{type:"button",class:"wwc-back"});
      const submit=el("button","",{type:"submit",class:gate||inAudit?"btn":"wwc-send"});
      const finalLabel=gate?"Unlock Free Resources":inAudit?"Request My Free Audit":"Submit";
      const notice=host.querySelector("[data-crm-notice]");
      form.append(...steps,trap,back,submit,status);
      if (notice)form.append(notice);
      let index=0, busy=false, started=false, viewed=false, finished=false;
      const show=()=>{
        steps.forEach((e,i)=>e.hidden=i!==index);
        back.hidden=index===0;
        submit.textContent=index===steps.length-1?finalLabel:"Continue";
      };
      const finish=()=>{
        if(finished)return;
        finished=true;
        storage(key,null);
        if(gate){
          storage(unlocked,"yes",true);
          host.hidden=true;
          gate.classList.add("is-unlocked");
          gate.querySelector(".lead-downloads a")?.focus({preventScroll:true});
        }else if(inAudit){
          audit.querySelector("[data-seo-audit-form-view]").hidden=true;
          const done=audit.querySelector("[data-seo-audit-success]");
          done.hidden=false;
          if(!audit.hidden)done.querySelector("button")?.focus();
        }else{
          const done=el("p","Thank you. Your submission has been received.",{role:"status",tabindex:"-1",class:"wwc-done"});
          host.replaceChildren(done);done.focus();
        }
      };
      let chain=Promise.resolve();
      function send(action,extra={}){
        const work=chain.catch(()=>{}).then(async()=>{
          if (finished)return {submitted:true};
          const result=await request({action,version,visit,...extra});
          if(result.submitted===true)finish();
          else if(result.ok!==true||action==="submit")throw Error();
          return result;
        });
        chain=work;
        return work;
      }
      const view=()=>{
        if (viewed||document.hidden||!host.getClientRects().length)return;
        viewed=true;
        send("view").catch(()=>{viewed=false});
      };
      const start=()=>{
        if(started)return;
        view();started=true;
        send("start").catch(()=>{started=false});
      };
      form.oninput=start;
      back.onclick=()=>{if(index&&!busy){index--;show();steps[index].querySelector("input,textarea,select")?.focus();}};
      form.onsubmit=async event=>{
        event.preventDefault();
        if (busy||finished)return;
        status.textContent="";
        for(const field of steps[index].querySelectorAll("input,select,textarea")){
          if (!field.reportValidity()) return;
          if(field.required && !field.value.trim()){status.textContent="Please complete all required fields.";field.focus();return;}
        }
        for(const group of steps[index].querySelectorAll("fieldset[data-required=true]")){
          if(!group.querySelector(":checked")){status.textContent="Select at least one option.";group.querySelector("input").focus();return;}
        }
        busy=submit.disabled=back.disabled=true;
        submit.textContent=gate?"Unlocking…":"Saving…";
        status.classList.remove("error","is-error");
        status.textContent="Saving your request…";
        try{
          await send("view");
          if(finished)return;
          await send("start");
          if(index<steps.length-1){
            await send("step",{step:index+1});index++;show();status.textContent="";
            steps[index].querySelector("input,textarea,select")?.focus();
          }else{
            const values=new FormData(form), answers={};
            for(const k of values.keys())if(/^q\d+$/.test(k))answers[k]=values.getAll(k);
            const campaign={};
            const tags=new URLSearchParams(location.search);
            for (const name of ["utm_source","utm_medium","utm_campaign","utm_content","utm_term"])if(tags.has(name))campaign[name]=tags.get(name);
            await send("submit",{answers,website:trap.value,campaign});
          }
        }catch(e){
          status.textContent=e.notice || "We couldn’t confirm your request. Your entries are still here. Please try again.";
          status.classList.add("error","is-error");
        }finally{busy=submit.disabled=back.disabled=false;show();}
      };
      show();host.replaceChildren(form);
      if(inAudit&&!audit.hidden)form.querySelector("input")?.focus();
      const observer=new IntersectionObserver(entries=>{
        if(entries.some(e=>e.isIntersecting)){view();if(viewed)observer.disconnect();}
      });
      observer.observe(host);
      document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!viewed)observer.observe(host);});
    }
    load();
  });
})();
