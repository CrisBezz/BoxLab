import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTransformExpression as parse} from '../src/transform-expression.js';

test('Exact Gizmo calculations support precedence, grouping and signed decimals',()=>{
 for(const [source,expected] of [['12/2',6],['2*(3+1)',8],['-(1.5-.5)/2',-.5],[' - .25 + 1e-1 ', -.15],['8/4/2',1],['8-4-2',2],['−12 ÷ 2 × .5',-3],['+2',2],['0',0]]){
  assert.equal(parse(source),expected,source);
 }
});

test('Exact Gizmo calculations reject invalid or excessive expressions instead of editing',()=>{
 for(const source of ['', ' ', '2/0', '0/0', '1e309', '1e308*1e308', '1e309/1e308', '2**3', '1+2oops', 'alert(1)', '2(4)', '(1+2', '1+2)', '2;3', '1,2', '0x10', '{}', '"5"', '1e', '2//3', '2\u0000', '('.repeat(48)+'1'+')'.repeat(48)]){
  assert.equal(parse(source),null,source);
 }
});
