import * as XLSX from 'xlsx'

export interface ExcelColumn<T = any> {
  label: string
  prop: keyof T | string
  width?: number
  formatter?: (val: any, row: T) => string | number
}

export function exportToExcel<T extends Record<string, any>>(options: {
  columns: ExcelColumn<T>[]
  rows: T[]
  filename: string
  sheetName?: string
}): void {
  const { columns, rows, filename, sheetName = '数据' } = options
  const header = columns.map(c => c.label)
  const body = rows.map(row =>
    columns.map(col => {
      const raw = row[col.prop as string]
      if (col.formatter) return col.formatter(raw, row)
      return raw !== undefined && raw !== null ? raw : ''
    })
  )
  const ws = XLSX.utils.aoa_to_sheet([header, ...body])
  ws['!cols'] = columns.map(c => ({ wch: c.width || 16 }))
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, sheetName)
  XLSX.writeFile(wb, `${filename}.xlsx`)
}
