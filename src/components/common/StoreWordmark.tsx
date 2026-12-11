import { storeConfig } from '../../config/store'

export default function StoreWordmark() {
  return (
    <span className="store-wordmark">
      <span className="store-wordmark-text">
        {storeConfig.name}
        <small>Kitchen &amp; Living</small>
      </span>
    </span>
  )
}
