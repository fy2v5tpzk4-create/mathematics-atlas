import test from 'node:test'
import assert from 'node:assert/strict'
import { tree, evaluateTree } from '../src/pathTree.js'
test('Every supported urn matches enumeration of labelled ordered draws', () => {
  for (let r = 0; r <= 8; r++)
    for (let b = 0; b <= 8; b++)
      for (const putBack of [false, true]) {
        if (r + b < 2) {
          assert.throws(() => tree(r, b, putBack))
          continue
        }
        const m = tree(r, b, putBack)
        const labels = 'R'.repeat(r) + 'B'.repeat(b)
        const pairs = { RR: 0, RB: 0, BR: 0, BB: 0 }
        for (let i = 0; i < labels.length; i++)
          for (let j = 0; j < labels.length; j++) if (putBack || i !== j) pairs[labels[i] + labels[j]]++
        for (const key of Object.keys(pairs)) {
          const cell = m.groups[key[0]][key[1]],
            row = m.groups[key[0]].count,
            branch = m.branches[key]
          assert.equal(cell, pairs[key])
          if (!row) assert.equal(branch, null)
          else assert.equal(cell * branch.den, row * branch.num)
        }
        assert.equal(m.groups.all.R * m.total, r * m.groups.all.count)
        assert.equal(m.independent, putBack || !r || !b)
      }
})
test('Equivalent input, wrong group, swapped branches, empty conditioning set and zero numerator', () => {
  const urn = tree(3, 2, false)
  assert.ok(evaluateTree(urn, { RR: '0.5', RB: '4/8', BR: '6/8', BB: '1-3/4' }, 'no').ok)
  for (const [v, err] of [
    ['3/5', 'population'],
    ['6/20', 'joint'],
    ['', 'blank'],
    ['0/0', 'format'],
  ])
    assert.equal(evaluateTree(urn, { RR: v }).flags.RR, err)
  assert.equal(evaluateTree(urn, { BR: '1/4' }).flags.BR, 'opposite')
  const mono = tree(0, 3, false)
  assert.ok(evaluateTree(mono, { BR: '0', BB: '1' }, 'yes').ok)
  assert.equal(mono.branches.RR, null)
  const one = tree(1, 1, false)
  assert.ok(evaluateTree(one, { RR: '0', RB: '1', BR: '1', BB: '0' }, 'no').ok)
  assert.equal(evaluateTree(one, { RR: '0', RB: '1', BR: '1', BB: '0' }, 'yes').ok, false)
})
