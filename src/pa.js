// Use only installed voices. The Mac development fallback is loopback-only.
export function localVoice(voices){
  const score=v=>/premium/i.test(v.name)?6:/enhanced/i.test(v.name)?5:
    /Samantha|Evan|Aaron|Nathan|Ava|Alex|Daniel|Zira|David/i.test(v.name)?4:
    /en[-_]US/i.test(v.lang)?3:1
  return voices.filter(v=>v.localService===true&&/^en[-_]/i.test(v.lang)&&
    !/Bells|Bad News|Boing|Cellos|Trinoids|Bubbles|Jester|Zarvox|Whisper|Wobble|Good News|Organ|Albert|Junior|Fred|Ralph|Bahh/i.test(v.name))
    .sort((a,b)=>score(b)-score(a))[0]
}
export function publicAddress(){
  const engine=window.speechSynthesis
  let current,ctx,node,token=0
  const mac=import.meta.env.DEV&&/Mac/.test(navigator.platform)&&['127.0.0.1','localhost'].includes(location.hostname)
  const voice=()=>engine&&window.SpeechSynthesisUtterance&&localVoice(engine.getVoices())
  // Chromium populates its voice list asynchronously after the first lookup.
  voice()
  const available=()=>voice()||mac
  function unlock(){
    if(mac&&window.AudioContext){
      ctx??=new AudioContext()
      if(ctx.state!=='running')ctx.resume().catch(()=>{})
    }
  }
  async function announce(text,stamp){
    try{
      unlock()
      await new Promise(resolve=>setTimeout(resolve,240))
      if(stamp!==token)return
      if(voice()){speak(text);return}
      const res=await fetch(import.meta.env.BASE_URL+'local-pa',{method:'POST',headers:{'x-local-pa':'1'},body:text,
        mode:'same-origin',credentials:'omit',redirect:'error',cache:'no-store'})
      if(!res.ok)throw Error()
      const data=await ctx.decodeAudioData(await res.arrayBuffer())
      if(stamp!==token)return
      const src=node=ctx.createBufferSource(),gain=ctx.createGain(),echo=ctx.createDelay(.2),tap=ctx.createGain()
      src.buffer=data
      gain.gain.value=.86
      echo.delayTime.value=.075;tap.gain.value=.105
      src.connect(gain).connect(ctx.destination)
      src.connect(echo).connect(tap).connect(ctx.destination)
      src.onended=()=>{if(stamp===token){current=null;node=null}}
      src.start()
    }catch{if(stamp===token)current=null}
  }
  function stop(){
    token++
    if(node){node.stop();node=null}
    if(current&&current!==true)engine?.cancel()
    current=null
  }
  function speak(text){
    const chosen=voice()
    if(!chosen&&!mac)return false
    stop()
    if(!chosen){current=true;announce(text,token);return true}
    const u=new SpeechSynthesisUtterance(text)
    u.voice=chosen;u.lang=chosen.lang;u.rate=1.03;u.pitch=.96
    u.onend=u.onerror=()=>{if(current===u)current=null}
    current=u
    engine.speak(u)
    return true
  }
  return {speak,stop,unlock,available,get active(){return !!current}}
}
