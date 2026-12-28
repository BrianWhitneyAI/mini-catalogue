const STORAGE_KEY = 'mmf-api-key'

export const getApiKey = () => localStorage.getItem(STORAGE_KEY) ?? ''
export const setApiKey = (key: string) => localStorage.setItem(STORAGE_KEY, key)

export async function findImages(link: string): Promise<string[]> {
  const key = getApiKey()
  if (!key) throw new Error('Add your MyMiniFactory API key first, using the API key button')
  const objectId = link.match(/myminifactory\.com\/object\/[^/?#]*?(\d+)\/?(?:[?#]|$)/)?.[1]
  if (!objectId) throw new Error('That does not look like a MyMiniFactory object link')

  // MyMiniFactory hides the reason for a failed request from web pages, so fetch just rejects
  const response = await fetch(
    `https://www.myminifactory.com/api/v2/objects/${objectId}?key=${encodeURIComponent(key)}`
  ).catch(() => undefined)
  if (!response?.ok) {
    throw new Error(
      'MyMiniFactory did not return that listing. Check that it still exists and that your API key is correct.'
    )
  }
  const { images }: { images: { is_primary: boolean; standard: { url: string } }[] } =
    await response.json()
  if (images.length === 0) throw new Error('That object has no images')
  images.sort((a, b) => Number(b.is_primary) - Number(a.is_primary))
  return images.map((image) => image.standard.url)
}
