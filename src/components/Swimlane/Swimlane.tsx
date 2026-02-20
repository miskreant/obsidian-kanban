import { memo, useCallback, useContext, useMemo, useRef } from 'preact/compat';
import { Droppable, StaticDroppable } from 'src/dnd/components/Droppable';
import { SortPlaceholder } from 'src/dnd/components/SortPlaceholder';
import { Sortable, StaticSortable } from 'src/dnd/components/Sortable';

import { Icon } from '../Icon/Icon';
import { Lanes } from '../Lane/Lane';
import { KanbanContext } from '../context';
import { c } from '../helpers';
import { DataTypes, Swimlane } from '../types';

export interface DraggableSwimlaneProps {
  swimlane: Swimlane;
  swimlaneIndex: number;
  isStatic?: boolean;
  isCollapsed?: boolean;
}

function DraggableSwimlaneRaw({
  swimlane,
  swimlaneIndex,
  isStatic,
  isCollapsed = false,
}: DraggableSwimlaneProps) {
  const { boardModifiers } = useContext(KanbanContext);
  const elementRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);

  const toggleCollapsed = useCallback(() => {
    boardModifiers.toggleSwimlaneCollapse(swimlaneIndex);
  }, [boardModifiers, swimlaneIndex]);

  const SortableComponent = isStatic ? StaticSortable : Sortable;
  const DroppableComponent = isStatic ? StaticDroppable : Droppable;

  // Create entity data for hierarchy purposes only - accepts nothing so it's not draggable
  const entityData = useMemo(() => ({
    id: swimlane.id,
    type: DataTypes.Swimlane,
    accepts: [], // Don't accept anything - swimlanes aren't drag targets
  }), [swimlane.id]);

  return (
    <DroppableComponent
      elementRef={elementRef}
      measureRef={measureRef}
      id={swimlane.id}
      index={swimlaneIndex}
      data={entityData}
    >
      <div className={c('swimlane-wrapper')} ref={measureRef}>
        <div ref={elementRef} style={{ display: 'flex', width: '100%' }}>
          {/* Rotated swimlane label */}
          <div
            className={c('swimlane-label')}
            onClick={toggleCollapsed}
            role="button"
            aria-label={`${isCollapsed ? 'Expand' : 'Collapse'} swimlane ${swimlane.data.title}`}
          >
            <div className={c('swimlane-label-inner')}>
              <span className={c('swimlane-title')}>{swimlane.data.title}</span>
              <Icon name={isCollapsed ? 'chevron-right' : 'chevron-down'} />
            </div>
          </div>

          {/* Lanes container */}
          {!isCollapsed && (
            <div className={c('swimlane-content')}>
              <SortableComponent axis="horizontal">
                <Lanes lanes={swimlane.children} collapseDir="horizontal" />
                <SortPlaceholder
                  accepts={[DataTypes.Lane]}
                  className={c('lane-placeholder')}
                  index={swimlane.children.length}
                />
              </SortableComponent>
            </div>
          )}
        </div>
      </div>
    </DroppableComponent>
  );
}

export const DraggableSwimlane = memo(DraggableSwimlaneRaw);

// Export a Swimlanes component similar to Lanes
export function Swimlanes({ swimlanes }: { swimlanes: Swimlane[] }) {
  return (
    <>
      {swimlanes.map((swimlane, i) => (
        <DraggableSwimlane
          key={swimlane.id}
          swimlane={swimlane}
          swimlaneIndex={i}
          isCollapsed={swimlane.data.collapsed}
        />
      ))}
    </>
  );
}
