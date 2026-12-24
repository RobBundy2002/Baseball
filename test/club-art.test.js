import test from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {logo,crest,wordmark} from '../src/art.js'
import {initials} from '../src/club-type.js'

test('all league identities are self-contained vector artwork for SVG textures',()=>{
  assert.equal(teams.length,50)
  for(const draw of [logo,crest,wordmark]){
    const marks=new Set()
    for(const team of teams){
      const art=draw(team)
      assert.match(art,/^<svg [^>]*xmlns="http:\/\/www.w3.org\/2000\/svg"/)
      assert.match(art,draw===wordmark?/viewBox="0 0 \d+ 44"/:/viewBox="0 0 200 200"/)
      assert.match(art,/<\/svg>$/)
      assert.ok(art.includes(team.primary),team.id)
      assert.doesNotMatch(art,/NaN|undefined|null|<text|<image|<use|\bid=|url\(|<style|\bhref=/)
      assert.equal(art.match(/<g /g)?.length,art.match(/<\/g>/g)?.length)
      if(draw===logo)assert.ok(art.includes(initials(team)))
      // Keep even recolored clubs visually distinct without relying on tags.
      const geometry=art.replace(initials(team),'').replaceAll(/#[a-f\d]{6}/ig,'')
      assert.ok(!marks.has(geometry),draw.name+' repeated for '+team.id)
      marks.add(geometry)
    }
  }
})
