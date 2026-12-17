import * as T from 'three';

// Each horizontal section is [height, half-width, half-depth, centre X, centre Z].
export function tools(group) {
  function add(geometry, color, metalness = 0) {
    const material = new T.MeshStandardMaterial({
      color, metalness, roughness: metalness ? .32 : .79, side: T.DoubleSide
    });
    const mesh = new T.Mesh(geometry,material);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function oval(color,x,y,z,w,h,d,angle=0,metal=0) {
    const mesh = add(new T.SphereGeometry(1,32,20),color,metal);
    mesh.scale.set(w,h,d);
    mesh.position.set(x,y,z);
    mesh.rotation.z = angle;
    return mesh;
  }

  function form(color,rows,folds=0,amount=.01) {
    const vertices = [], indices = [];
    const count = folds ? 128 : 64;
    const curves = [1,2,3,4].map(k => new T.SplineCurve(
      rows.map((row,i) => new T.Vector2(i,row[k] ?? 0))));
    const levels = (rows.length-1)*5;
    for (let i=0;i<=levels;i++) {
      const t=i/levels;
      const [w,d,x,z]=curves.map(c=>c.getPoint(t).y);
      const h=T.MathUtils.lerp(rows[0][0],rows.at(-1)[0],t);
      const j=Math.min(rows.length-2,Math.floor(t*(rows.length-1)));
      const y=T.MathUtils.lerp(rows[j][0],rows[j+1][0],t*(rows.length-1)-j);
      for(let k=0;k<count;k++) {
        const a=k*2*Math.PI/count;
        const ripple=folds ? amount*(.75*Math.sin(folds*a+.45*Math.sin(8*h))+
          .25*Math.sin(7*a+12*h)) : 0;
        vertices.push(x+(w+ripple)*Math.sin(a),y,z+(d+ripple)*Math.cos(a));
        if(i) {
          const p=i*count+k,q=i*count+(k+1)%count;
          indices.push(p-count,q-count,p,p,q-count,q);
        }
      }
    }
    const last=levels*count;
    for(let i=1;i<count-1;i++) indices.push(0,i+1,i,last,last+i,last+i+1);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return add(geo,color);
  }
  function cord(color,points,r=.005,metal=0) {
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return add(new T.TubeGeometry(path,32,r,8),color,metal);
  }
  return {form,oval,cord};
}

export function sculpt(group,male) {
  const {form,oval,cord}=tools(group);
  const skin=0xcab39b, leather=0x281f1c, gold=0xbf9051;
  const shoulder=male?.356:.303;
  form(skin,[[1.29,.14,.11],[1.43,.284,.187],[1.59,.273,.179],[1.8,male?.243:.19,.14],
    [2.02,male?.284:.234,.167],[2.19,male?.317:.258,.18,0,.013],
    [2.33,shoulder,.145],[2.4,shoulder*.84,.114],[2.46,.137,.099],[2.52,.087,.091],[2.68,.094,.096]]);
  form(skin,[[2.565,.047,.061,0,.085],[2.61,.101,.112,0,.047],[2.69,.137,.146,0,.02],
    [2.77,.151,.17],[2.87,.148,.171],[2.96,.11,.13],[3,.024,.03]]);
  oval(skin,0,2.735,.163,.022,.061,.028);
  oval(skin,0,2.699,.18,.025,.019,.023);
  cord(0x956e5b,[[-.037,2.65,.162],[0,2.647,.169],[.037,2.65,.162]],.003);
  for(const s of [-1,1]) {
    oval(skin,s*.146,2.731,0,.022,.047,.031);
    cord(0x755443,[[s*.029,2.765,.168],[s*.063,2.762,.156],[s*.092,2.77,.136]],.004);
    cord(0x705345,[[s*.028,2.804,.17],[s*.067,2.817,.154],[s*.101,2.806,.129]],.006);
    oval(gold,s*.154,2.685,.02,.012,.015,.012,0,.7);
    const a=s*shoulder;
    form(skin,[[1.23,.021,.026,a+s*.095,.078],[1.34,.044,.063,a+s*.103,.067],
      [1.45,.043,.049,a+s*.109,.044],[1.65,.069,.076,a+s*.095,0],
      [1.85,.066,.068,a+s*.073,-.034],[2.1,.083,.092,a+s*.036],
      [2.29,.095,.107,a],[2.38,.046,.065,a-s*.017]]);
    for(let i=0;i<4;i++) oval(skin,a+s*.093,1.224+.009*Math.abs(i-1),.036+i*.027,.018,.088-i*.005,.014,-s*.11);
    oval(skin,a+s*.077,1.324,.124,.024,.065,.024,-s*.26);
    const x=s*.15;
    form(skin,[[.073,.055,.066,x],[.22,.052,.067,x],[.52,.096,.105,x,-.024],
      [.72,.082,.087,x,.018],[.83,.094,.105,x,.028],[1.09,.126,.131,x],
      [1.37,.147,.156,x-s*.013],[1.52,.111,.119,x-s*.012]]);
    form(leather,[[.002,.094,.2,x,.096],[.043,.097,.203,x,.096],[.092,.093,.192,x,.091],
      [.133,.084,.132,x,.048],[.194,.07,.082,x],[.218,.069,.08,x]]);
    form(0x151514,[[0,.096,.203,x,.096],[.038,.1,.208,x,.096]]);
    oval(gold,x,.121,.197,.058,.009,.012,0,.65);
  }
}
