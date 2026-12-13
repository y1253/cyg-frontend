import { describe, expect, it } from 'vitest'
import { acceptRequestFiles, MAX_REQUEST_FILE_BYTES } from './request-files'

const file = (name: string, size = 10) => ({ name, size }) as File

describe('acceptRequestFiles', () => {
  it('takes documents and pictures, any case', () => {
    const r = acceptRequestFiles([file('a.PDF'), file('b.docx'), file('c.heic')], 0)
    expect(r.files.map((f) => f.name)).toEqual(['a.PDF', 'b.docx', 'c.heic'])
    expect(r.problem).toBeNull()
  })

  it('skips a refused type or a file over 25 MB, naming the first', () => {
    const r = acceptRequestFiles([file('x.exe'), file('ok.png'), file('big.pdf', MAX_REQUEST_FILE_BYTES + 1)], 0)
    expect(r.files.map((f) => f.name)).toEqual(['ok.png'])
    expect(r.problem).toEqual({ kind: 'badType', name: 'x.exe' })
  })

  it('stops at 10 with what is already there', () => {
    const r = acceptRequestFiles([file('a.png'), file('b.png'), file('c.png')], 8)
    expect(r.files).toHaveLength(2)
    expect(r.problem).toEqual({ kind: 'tooMany', max: 10 })
  })
})
