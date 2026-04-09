import { useEffect, useState } from 'react'

function getFlags() {
  const w = window.innerWidth
  return {
    isSmall: w <= 480,
    isTiny: w <= 360,
    isUltra: w >= 1600
  }
}

export default function useResponsive() {
  const [flags, setFlags] = useState(() => getFlags())

  useEffect(() => {
    const onResize = () => setFlags(getFlags())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return flags
}
