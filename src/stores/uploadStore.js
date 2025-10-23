import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUploadStore = defineStore('upload', () => {
  const pendingFiles = ref([]) // [{ uid, name, size, type, raw, status, percentage }]

  const addFile = (fileItem) => {
    pendingFiles.value.push(fileItem)
  }

  const removeByUid = (uid) => {
    const idx = pendingFiles.value.findIndex(f => f.uid === uid)
    if (idx !== -1) pendingFiles.value.splice(idx, 1)
  }

  const clear = () => {
    pendingFiles.value = []
  }

  const updateByUid = (uid, patch) => {
    const f = pendingFiles.value.find(f => f.uid === uid)
    if (f) Object.assign(f, patch)
  }

  return { pendingFiles, addFile, removeByUid, clear, updateByUid }
})
