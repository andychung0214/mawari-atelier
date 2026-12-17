import * as T from 'three';
import { tools } from './forms.js';
import { getDefaultTransform } from '../data/catalog.js';

export function tailor(item,anchor) {
  const mesh=new T.Group();
  const {form,oval,cord}=tools(mesh);
  const male=anchor.type==='man';
  const c=new T.Color(item.palette);
  const edge=c.clone().multiplyScalar(.62);
  const trim=0x372821, gold=0xd6ac67;
  const shoulder=male?.356:.303;
  const pivot=anchor.position[1];
  const defaults=getDefaultTransform(item.category,anchor.type);
  if(item.category==='headwear') {
    const wide=item.id==='hat-ink';
    const r=wide?.335:.24;
    form(c,[[2.84,r,.98*r],[2.851,r,.98*r],[2.883,.166,.19]],12,.003);
    form(c,[[2.858,.177,.196],[2.98,.165,.181],[3.044,wide?.151:.117,.149],[3.06,wide?.12:.04,.099]]);
    form(trim,[[2.868,.18,.2],[2.916,.176,.194]]);
    oval(gold,.125,2.892,.144,.029,.018,.018,0,.7);
  } else if(item.category==='top') {
    const jacket=item.id==='top-wine';
    const waist=male?.292:.263;
    const chest=male?.349:.292;
    const hem=jacket?1.68:1.595;
    form(c,[[hem,.316,.227],[hem+.044,.315,.225],[1.83,waist,.197],
      [2.04,chest-.02,.211],[2.2,chest,.236,0,.012],[2.34,shoulder+.032,.188],
      [2.403,shoulder*.88,.15],[2.47,.116,.115]],17,.008);
    form(edge,[[hem-.004,.319,.23],[hem+.017,.32,.231]],17,.005);
    form(c,[[2.438,.155,.139],[2.49,.113,.119],[2.531,.11,.117]]);
    for(const s of [-1,1]) {
      const x=s*shoulder;
      const end=jacket?1.48:1.88;
      const offset=jacket?.106:.073;
      form(c,[[end,.104,.115,x+s*offset,-.006],[end+.09,.118,.129,x+s*offset,-.01],
        [2.1,.112,.124,x+s*.037],[2.302,.115,.132,x],[2.385,.074,.098,x-s*.021],
        [2.402,.04,.062,x-s*.04]],11,.007);
      form(edge,[[end-.015,.106,.12,x+s*offset],[end+.034,.112,.125,x+s*offset]]);
      cord(edge,[[s*.09,2.504,.076],[s*.132,2.415,.139],[s*.082,2.319,.199],[0,2.226,.254]],.022);
      cord(edge,[[s*.26,2.32,-.13],[s*.15,2.29,-.191],[0,2.28,-.216]],.004);
    }
    cord(edge,[[0,hem,.236],[0,1.83,.208],[0,2.04,.223],[0,2.23,.258]],.011);
    for(const [y,z] of [[1.74,.227],[1.87,.218],[2,.228],[2.13,.259],[2.24,.262]])
      oval(gold,0,y,z,.016,.016,.009,0,.65);
  } else {
    if(item.category==='bottom') {
      const w=item.id==='pants-ink'?.151:.117;
      for(const s of [-1,1]) {
        const x=s*.155;
        form(c,[[.148,w,.149,x],[.203,w+.004,.159,x],[.259,w-.006,.144,x],
          [.533,w,.15,x,-.016],[.802,w+.003,.15,x,.022],[1.09,.15,.169,x],
          [1.322,.159,.186,x-s*.007],[1.51,.149,.18,x-s*.015]],13,.006);
        form(edge,[[.146,w+.002,.151,x],[.168,w+.005,.155,x]]);
        cord(edge,[[x,.168,.158],[x,.54,.143],[x,.8,.18],[x,1.29,.194]],.003);
      }
      form(c,[[1.257,.178,.145],[1.36,.283,.193],[1.465,.306,.21],[1.74,.257,.174]],16,.006);
    } else {
      const pleats=item.id==='skirt-copper';
      const hem=pleats?.306:.568;
      form(c,[[hem,.444,.335],[hem+.045,.442,.33],[1.03,.359,.253],
        [1.44,.316,.218],[1.74,.256,.176]],pleats?32:12,pleats?.018:.009);
      form(edge,[[hem-.006,.447,.338],[hem+.016,.447,.338]],pleats?32:12,pleats?.018:.009);
      if(!pleats) cord(edge,[[.19,1.56,.193],[.097,1.17,.253],[-.128,hem,.335]],.009);
    }
    form(trim,[[1.594,.323,.237],[1.674,.322,.235]]);
    oval(gold,0,1.632,.24,.055,.031,.01,0,.72);
    oval(trim,0,1.632,.249,.04,.021,.007);
  }
  for(const child of mesh.children) child.position.y-=pivot;
  function updateTransform(t=defaults) {
    mesh.position.set(t.x*anchor.size[0],pivot+(t.y-defaults.y)*anchor.size[1],0);
    mesh.scale.setScalar(t.scale/defaults.scale);
    mesh.rotation.z=T.MathUtils.degToRad(t.rotation);
    for(const {material} of mesh.children) {
      material.opacity=t.opacity;
      material.transparent=t.opacity<1;
    }
  }
  updateTransform(item.transform);
  return {mesh,ready:Promise.resolve(mesh),updateTransform};
}
