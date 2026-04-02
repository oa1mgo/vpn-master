import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useSubscriptionStore = defineStore('subscriptions', () => {
  const subscriptions = ref([])
  const processors = ref([])

  function setSubscriptions(list) {
    subscriptions.value = list
  }

  function addSubscription(sub) {
    subscriptions.value.push(sub)
  }

  function removeSubscription(index) {
    subscriptions.value.splice(index, 1)
  }

  function setProcessors(list) {
    processors.value = list
  }

  function addProcessor(processor) {
    processors.value.push(processor)
  }

  function removeProcessor(index) {
    processors.value.splice(index, 1)
  }

  function updateProcessor(index, updated) {
    if (index >= 0 && index < processors.value.length) {
      processors.value[index] = { ...processors.value[index], ...updated }
    }
  }

  function reorderProcessors(from, to) {
    const list = processors.value
    const [moved] = list.splice(from, 1)
    list.splice(to, 0, moved)
  }

  return {
    subscriptions,
    processors,
    setSubscriptions,
    addSubscription,
    removeSubscription,
    setProcessors,
    addProcessor,
    removeProcessor,
    updateProcessor,
    reorderProcessors
  }
})
