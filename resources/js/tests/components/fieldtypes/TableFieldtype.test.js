import { mount } from '@vue/test-utils';
import { expect, onTestFinished, test, vi } from 'vitest';
import { computed, nextTick } from 'vue';
import * as Globals from '@/bootstrap/globals';
import TableFieldtype from '@/components/fieldtypes/TableFieldtype.vue';
import { containerContextKey } from '@/components/ui/Publish/Container.vue';
import { Input, Button } from '@/components/ui';

Object.keys(Globals).forEach((fn) => (window[fn] = Globals[fn]));

test('value cells get content direction while chrome does not', () => {
    document.documentElement.setAttribute('dir', 'ltr');

    const wrapper = mount(TableFieldtype, {
        props: {
            value: [{ cells: ['hello', 'world'] }],
            handle: 'table',
        },
        components: {
            'ui-input': Input,
            'ui-button': Button,
        },
        global: {
            provide: {
                [containerContextKey]: {
                    direction: computed(() => 'rtl'),
                },
            },
        },
    });

    const input = wrapper.find('input');
    expect(input.attributes('dir')).toBe('rtl');

    const deleteColumnButton = wrapper.find('[aria-label="Delete Column"]');
    expect(deleteColumnButton.attributes('dir')).toBeUndefined();
});

test('Esc leaves fullscreen and the action says how', async () => {
    window.Statamic = { $fieldActions: { get: () => [] } };
    onTestFinished(() => delete window.Statamic);
    const bindings = [];
    const wrapper = mount(TableFieldtype, {
        props: {
            value: [{ cells: ['hello'] }],
            handle: 'table',
            config: { fullscreen: true },
        },
        components: {
            'ui-input': Input,
            'ui-button': Button,
        },
        global: {
            provide: {
                [containerContextKey]: {
                    direction: computed(() => 'ltr'),
                },
            },
            mocks: {
                $keys: {
                    bindGlobal: (key, callback) => {
                        const binding = { key, callback, destroy: vi.fn() };
                        bindings.push(binding);
                        return binding;
                    },
                },
            },
            stubs: { portal: { template: '<div><slot /></div>' } },
        },
    });
    onTestFinished(() => wrapper.unmount());
    const title = () => wrapper.vm.internalFieldActions[0].title;

    expect(title()).toMatch(/^Fullscreen/);

    wrapper.vm.toggleFullscreen();
    await nextTick();

    expect(title()).toMatch(/^Exit Fullscreen .* or Esc\)$/);
    expect(bindings.map((b) => b.key)).toEqual(['esc']);

    bindings[0].callback();
    await nextTick();

    expect(wrapper.vm.fullScreenMode).toBe(false);
    expect(title()).toMatch(/^Fullscreen/);
    expect(bindings[0].destroy).toHaveBeenCalled();
});
