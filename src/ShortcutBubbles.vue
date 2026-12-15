<template>
  <div class="bubbles" :class="{ panel }" aria-hidden="true">
    <div v-for="bubble in bubbles" :key="bubble.code" class="bubble"
      :class="{ 'point-down': bubble.pointDown }" :style="panel ? undefined : placement(bubble)">
      <div v-for="entry in bubble.entries" :key="entry.id" class="entry">
        <strong class="combination" :class="{ short: entry.short }">{{ entry.chord }}</strong>
        <span class="description">{{ entry.description }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({ bubbles: { type: Array, required: true }, panel: Boolean })

// The keyboard is 18.5 units wide, with key edges on quarter-unit boundaries.
function placement({ start, end, center }) {
  return {
    gridColumn: `${start * 4 + 1} / ${end * 4 + 1}`,
    '--pointer': `${(center - start) / (end - start) * 100}%`
  }
}
</script>

<style scoped>
.bubbles {
  display: grid;
  grid-template-columns: repeat(74, minmax(0, 1fr));
  padding: 0.78cqw 0 0.8cqw;
}

.bubble {
  position: relative;
  grid-row: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.18cqw;
  margin: 0 0.185cqw;
  padding: 0.44cqw 0.1cqw;
  border-radius: 0.52cqw;
  background: #131416;
  box-shadow: inset 0 0 0 0.085cqw var(--glow), 0 0.15cqw 0.35cqw #0005;
  color: #fafafa;
  font-size: 0.94cqw;
  font-weight: 520;
  letter-spacing: -0.016em;
  line-height: 1.23;
  text-align: center;
  text-rendering: geometricPrecision;
  overflow-wrap: anywhere;
}

.bubbles:not(.panel) .bubble::before {
  content: '';
  position: absolute;
  top: 0.09cqw;
  left: var(--pointer);
  width: 0.75cqw;
  height: 0.75cqw;
  background: inherit;
  box-shadow: 0.09cqw 0.09cqw 0 var(--glow);
  transform: translate(-50%, -50%) rotate(225deg);
}

.bubbles .bubble.point-down::before {
  top: calc(100% - 0.09cqw);
  transform: translate(-50%, -50%) rotate(45deg);
}

.entry {
  display: grid;
  gap: 0.2cqw;
}

.combination {
  color: var(--accent);
  font-size: 0.97cqw;
  font-weight: 640;
  letter-spacing: -0.02em;
}

.combination.short { white-space: nowrap; }

.panel {
  flex: 1;
  align-self: stretch;
  grid-template-columns: none;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  margin-left: calc(var(--unit) * 0.5);
  padding: 0;
}

.panel .bubble {
  margin-block: 0.1cqw;
  padding-block: 0;
  gap: 0.2cqw;
  font-size: 0.89cqw;
  line-height: 1.08;
}

.panel .entry { gap: 0.02cqw; }
.panel .combination { font-size: 0.9cqw; }
</style>
