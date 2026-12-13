// Bounded arithmetic for the Total Gizmo's existing exact-value palette.
// No identifiers, functions, implicit multiplication or assignment.
export const MAX_TRANSFORM_EXPRESSION_LENGTH=96;
export function parseTransformExpression(text){
  if(typeof text!=='string'||text.length>MAX_TRANSFORM_EXPRESSION_LENGTH)return null;
  const source=text.replace(/[−×÷]/g,c=>({'−':'-','×':'*','÷':'/'}[c]));
  const literal=/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/iy;
  let i=0;
  function peek(){while(i<source.length&&/\s/.test(source[i]))i++;return source[i];}
  function finite(n){if(!Number.isFinite(n))throw new Error('Non-finite expression');return n;}
  function atom(){
    if(peek()==='('){
      i++;
      const v=sum();
      if(peek()!==')')throw new Error('Unclosed expression');
      i++;
      return v;
    }
    literal.lastIndex=i;
    const token=literal.exec(source);
    if(!token)throw new Error('Expected number');
    i=literal.lastIndex;
    return finite(Number(token[0]));
  }
  function signed(){
    let sign=1;
    for(let c=peek();c==='+'||c==='-';c=peek()){if(c==='-')sign=-sign;i++;}
    return sign*atom();
  }
  function product(){
    let n=signed();
    for(let op=peek();op==='*'||op==='/';op=peek()){
      i++;
      const v=signed();
      n=finite(op==='*'?n*v:n/v);
    }
    return n;
  }
  function sum(){
    let n=product();
    for(let op=peek();op==='+'||op==='-';op=peek()){
      i++;
      const v=product();
      n=finite(op==='+'?n+v:n-v);
    }
    return n;
  }
  try{const value=sum();return i===source.length?value:null;}catch{return null;}
}
