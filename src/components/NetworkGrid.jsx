import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import * as d3 from 'd3';

const ROUTES = {
  'Subnet_A': ['External', 'Gateway', 'Firewall', 'Subnet_A'],
  'Subnet_B': ['External', 'Gateway', 'Firewall', 'Subnet_B'],
  'Subnet_C': ['External', 'Gateway', 'Firewall', 'Subnet_C'],
  'Gateway': ['External', 'Gateway']
};

const NetworkGrid = forwardRef(({}, ref) => {
  const d3Container = useRef(null);
  const simulationRef = useRef(null);
  const svgRef = useRef(null);
  const dataRef = useRef(null);
  const breachTimerRef = useRef(null);
  const packetIntervalRef = useRef(null);

  // Expose imperative methods
  useImperativeHandle(ref, () => ({
    animateBreach: (sourceId, targetId, attackType) => {
      triggerBreachAnimation(sourceId, targetId, attackType);
    },
    resetGrid: () => {
      resetGridState();
    }
  }));

  const resetGridState = () => {
    if (breachTimerRef.current) clearTimeout(breachTimerRef.current);
    if (packetIntervalRef.current) clearInterval(packetIntervalRef.current);
    
    if (!svgRef.current) return;
    const svg = svgRef.current;

    // Remove all packets and breach labels
    svg.selectAll('.data-packet').remove();
    svg.selectAll('.breach-label').remove();

    // Reset node colors and filters
    svg.selectAll('.node-ring')
      .transition().duration(500)
      .attr('stroke', 'rgba(0,243,255,0.3)')
      .style('filter', 'url(#glow)');

    svg.selectAll('.node-inner')
      .transition().duration(500)
      .attr('stroke', '#00f3ff')
      .style('filter', 'url(#glow)');

    // Reset label colors
    svg.selectAll('.node-label')
      .transition().duration(500)
      .style('fill', '#00f3ff');
      
    // Remove pulse rings
    svg.selectAll('.pulse-ring').remove();
  };

  const triggerBreachAnimation = (sourceId, targetId, attackType) => {
    resetGridState(); // Clear any existing animations
    if (!svgRef.current || !dataRef.current) return;

    const svg = svgRef.current;
    const data = dataRef.current;

    const route = ROUTES[targetId] || [sourceId, targetId];
    
    const attackColor = '#ff003c'; // Neon red for malicious payload

    // 1. Color nodes in the route
    const affectedNodes = svg.selectAll('.node-group').filter(d => route.includes(d.id));
    
    affectedNodes.select('.node-ring')
      .transition().duration(500)
      .attr('stroke', attackColor)
      .style('filter', 'url(#alertGlow)');
      
    affectedNodes.select('.node-inner')
      .transition().duration(500)
      .attr('stroke', attackColor)
      .style('filter', 'url(#alertGlow)');

    affectedNodes.select('.node-label')
      .transition().duration(500)
      .style('fill', attackColor);

    // 2. Add pulse ring to target node
    affectedNodes.filter(d => d.id === targetId)
      .append('circle')
      .attr('class', 'pulse-ring')
      .attr('r', 7)
      .attr('fill', 'none')
      .attr('stroke', attackColor)
      .attr('stroke-width', 2)
      .attr('opacity', 0.8)
      .each(function() {
        d3.select(this)
          .transition()
          .duration(1000)
          .attr('r', 35)
          .attr('opacity', 0)
          .on('end', function repeat() {
            d3.select(this)
              .attr('r', 7)
              .attr('opacity', 0.8)
              .transition()
              .duration(1000)
              .attr('r', 35)
              .attr('opacity', 0)
              .on('end', repeat);
          });
      });

    // 3. Animate Data Packets along the path
    const spawnPacket = () => {
      const packet = svg.append('circle')
        .attr('class', 'data-packet')
        .attr('r', 4)
        .attr('fill', '#fff')
        .style('filter', 'url(#alertGlow)'); // Glow will pick up the drop shadow, giving it a bright core

      // Sequence the transitions hop-by-hop
      let transition = packet.transition().duration(0);
      
      for (let i = 0; i < route.length - 1; i++) {
        const src = data.nodes.find(n => n.id === route[i]);
        const tgt = data.nodes.find(n => n.id === route[i+1]);
        
        if (i === 0) {
           packet.attr('cx', src.x).attr('cy', src.y);
        }

        transition = transition.transition()
          .duration(attackType === 'brute_force' ? 300 : 600)
          .ease(d3.easeLinear)
          .attrTween('cx', () => d3.interpolateNumber(src.x, tgt.x))
          .attrTween('cy', () => d3.interpolateNumber(src.y, tgt.y));
      }

      transition.on('end', function() {
        d3.select(this)
          .transition().duration(150)
          .attr('r', 12)
          .attr('opacity', 0)
          .remove();
      });
    };

    // Spawn packets repeatedly based on attack type
    const interval = attackType === 'brute_force' ? 120 : 350;
    packetIntervalRef.current = setInterval(spawnPacket, interval);

    // 4. Dynamic Node State (BREACH DETECTED after 3s)
    breachTimerRef.current = setTimeout(() => {
      affectedNodes.filter(d => d.id === targetId)
        .append('text')
        .attr('class', 'breach-label')
        .text('BREACH_DETECTED')
        .attr('x', -40)
        .attr('y', -20)
        .style('fill', '#ff003c')
        .style('font-size', '10px')
        .style('font-weight', 'bold')
        .style('font-family', 'Fira Code, monospace')
        .style('text-shadow', '0 0 10px #ff003c')
        .style('opacity', 0)
        .each(function() {
          d3.select(this)
            .transition().duration(300).style('opacity', 1)
            .transition().duration(300).style('opacity', 0.2)
            .on('end', function repeat() {
              d3.select(this)
                .transition().duration(300).style('opacity', 1)
                .transition().duration(300).style('opacity', 0.2)
                .on('end', repeat);
            });
        });
    }, 3000);
  };

  useEffect(() => {
    if (!d3Container.current) return;

    const container = d3Container.current;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    const data = {
      nodes: [
        { id: 'Gateway', group: 1, label: 'MAIN_GW' },
        { id: 'Firewall', group: 1, label: 'FIREWALL' },
        { id: 'Subnet_A', group: 2, label: 'AUTH_SRV' },
        { id: 'Subnet_B', group: 2, label: 'DB_SRV' },
        { id: 'Subnet_C', group: 2, label: 'WEB_SRV' },
        { id: 'Endpoint_1', group: 3, label: 'TRAINEE_WKSTN' },
        { id: 'Endpoint_2', group: 3, label: 'SEC_OPS' },
        { id: 'Endpoint_3', group: 3, label: 'LOG_COLLECTOR' },
        { id: 'External', group: 4, label: 'EXT_NET' },
      ],
      links: [
        { source: 'External', target: 'Gateway' },
        { source: 'Gateway', target: 'Firewall' },
        { source: 'Firewall', target: 'Subnet_A' },
        { source: 'Firewall', target: 'Subnet_B' },
        { source: 'Firewall', target: 'Subnet_C' },
        { source: 'Subnet_A', target: 'Endpoint_1' },
        { source: 'Subnet_B', target: 'Endpoint_2' },
        { source: 'Subnet_C', target: 'Endpoint_3' },
        { source: 'Endpoint_2', target: 'Endpoint_3' },
      ]
    };
    dataRef.current = data;

    // Cleanup previous render
    d3.select(container).selectAll('*').remove();
    if (simulationRef.current) {
      simulationRef.current.stop();
    }

    const svg = d3.select(container)
      .append('svg')
      .attr('width', '100%')
      .attr('height', '100%')
      .attr('viewBox', `0 0 ${width} ${height}`);
    
    svgRef.current = svg;

    // SVG Filters
    const defs = svg.append('defs');
    
    // Normal Cyan Glow
    const glowFilter = defs.append('filter').attr('id', 'glow').attr('x', '-50%').attr('y', '-50%').attr('width', '200%').attr('height', '200%');
    glowFilter.append('feGaussianBlur').attr('stdDeviation', '4').attr('result', 'blur');
    const feMerge = glowFilter.append('feMerge');
    feMerge.append('feMergeNode').attr('in', 'blur');
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

    // High Alert Glow (Red)
    const alertFilter = defs.append('filter').attr('id', 'alertGlow').attr('x', '-50%').attr('y', '-50%').attr('width', '200%').attr('height', '200%');
    alertFilter.append('feGaussianBlur').attr('stdDeviation', '6').attr('result', 'blur');
    const feMergeAlert = alertFilter.append('feMerge');
    feMergeAlert.append('feMergeNode').attr('in', 'blur');
    feMergeAlert.append('feMergeNode').attr('in', 'SourceGraphic');

    const simulation = d3.forceSimulation(data.nodes)
      .force('link', d3.forceLink(data.links).id(d => d.id).distance(100))
      .force('charge', d3.forceManyBody().strength(-400))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(40));

    simulationRef.current = simulation;

    // Links
    const link = svg.append('g')
      .selectAll('line')
      .data(data.links)
      .join('line')
      .attr('stroke', 'rgba(0,243,255,0.2)')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '2 2'); // Scanline look

    // Nodes group
    const node = svg.append('g')
      .selectAll('g')
      .data(data.nodes)
      .join('g')
      .attr('class', 'node-group')
      .style('cursor', 'pointer');

    // Outer ring (glow)
    node.append('circle')
      .attr('class', 'node-ring')
      .attr('r', 16)
      .attr('fill', 'none')
      .attr('stroke', 'rgba(0,243,255,0.3)')
      .attr('stroke-width', 1.5)
      .style('filter', 'url(#glow)')
      .each(function() {
        // Continuous ambient pulse on the outer ring
        d3.select(this)
          .transition()
          .duration(2000)
          .attr('r', 18)
          .attr('stroke-opacity', 0.6)
          .on('end', function repeat() {
            d3.select(this)
              .transition().duration(2000).attr('r', 14).attr('stroke-opacity', 0.2)
              .transition().duration(2000).attr('r', 18).attr('stroke-opacity', 0.6)
              .on('end', repeat);
          });
      });

    // Inner circle
    node.append('circle')
      .attr('class', 'node-inner')
      .attr('r', 6)
      .attr('fill', '#05050a')
      .attr('stroke', '#00f3ff')
      .attr('stroke-width', 2.5)
      .style('filter', 'url(#glow)');

    // Label
    node.append('text')
      .attr('class', 'node-label')
      .text(d => d.label)
      .attr('x', 22)
      .attr('y', 4)
      .style('fill', '#00f3ff')
      .style('font-size', '9px')
      .style('font-weight', '600')
      .style('font-family', 'Fira Code, monospace')
      .style('text-transform', 'uppercase')
      .style('letter-spacing', '1.5px');

    // Drag behavior
    const drag = d3.drag()
      .on('start', (event, d) => {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event, d) => {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on('end', (event, d) => {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
      });

    node.call(drag);

    simulation.on('tick', () => {
      link
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y);

      node.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    // Cleanup on unmount
    return () => {
      if (breachTimerRef.current) clearTimeout(breachTimerRef.current);
      if (packetIntervalRef.current) clearInterval(packetIntervalRef.current);
      simulation.stop();
      simulationRef.current = null;
      d3.select(container).selectAll('*').remove();
    };
  }, []);

  return (
    <div className="glass-panel w-full h-[500px] relative overflow-hidden">
      {/* Node count */}
      <div className="absolute top-4 right-4 z-10">
        <span className="terminal-font text-[9px] text-cyan-800 bg-black/60 px-2 py-1 backdrop-blur-sm border border-cyan-500/20">
          NODES: 9 // LINKS: 9
        </span>
      </div>

      {/* D3 Container */}
      <div ref={d3Container} className="w-full h-full" />

      {/* Bottom status bar */}
      <div className="absolute bottom-0 left-0 right-0 bg-black/70 backdrop-blur-sm px-4 py-1.5 flex justify-between items-center border-t border-cyan-500/10">
        <span className="terminal-font text-[9px] text-cyan-900">
          TOPOLOGY: MESH_v3 // PROTOCOL: TCP/IP
        </span>
      </div>
    </div>
  );
});

NetworkGrid.displayName = 'NetworkGrid';

export default NetworkGrid;
