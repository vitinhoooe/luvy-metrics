import { Sora } from 'next/font/google'
import { CascaConta } from './CascaConta'
import '../app.css'
import './login3d.css'

const sora = Sora({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--mk-sans' })

export default function ContaLayout({ children }: { children: React.ReactNode }) {
  return <CascaConta fonte={sora.variable}>{children}</CascaConta>
}
