import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import Matter from './matter.jsx';
import Evidence from './evidence.jsx';
import Queue from './queue.jsx';
mkdirSync("dist", {recursive:true});
const nav = JSON.parse(readFileSync('nav.json','utf8'));
for (const [key,file,title,Frame] of [['matter','index','Matter Detail',Matter],['evidence','evidence','Evidence & Exhibits',Evidence],['queue','review','Human Review Queue',Queue]]) {
  const markup = renderToStaticMarkup(<Frame/>).replace(/<a\b([^>]*)>/g,(tag,attrs)=>{
    const id = /data-node-id="([^"]+)"/.exec(attrs)?.[1];
    return nav[key][id] && !/\bhref=/.test(attrs) ? '<a'+attrs+' href="'+nav[key][id]+'">' : tag;
  });
  writeFileSync('dist/'+file+'.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>'+title.replace('&','&amp;')+' | ZiaFlow Legal</title><link rel="stylesheet" href="/design.css"></head><body><nav class="preview-nav" aria-label="Prototype screens"><strong>Design preview · Fictional data</strong><a href="/">Matter Detail</a><a href="/evidence.html">Evidence &amp; Exhibits</a><a href="/review.html">Human Review Queue</a><span>Workflow controls not connected</span></nav><main class="figma-frame">'+markup+'</main></body></html>');
}
