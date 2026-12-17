import { FortuneResultView } from '@/components/fortune/fortune-result-view'

export default function Loading() {
  return <FortuneResultView state={{ status: 'calculating' }} />
}
