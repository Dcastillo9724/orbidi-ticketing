import pytest

def test_create_ticket(client, auth_headers):
    response = client.post("/api/tickets/", json={
        "title": "Test ticket",
        "description": "Test description",
        "priority": "medium",
    }, headers=auth_headers)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test ticket"
    assert data["status"] == "open"
    assert data["ticket_number"] >= 1

def test_get_tickets(client, auth_headers):
    # Crear dos tickets
    client.post("/api/tickets/", json={"title": "Ticket 1"}, headers=auth_headers)
    client.post("/api/tickets/", json={"title": "Ticket 2"}, headers=auth_headers)

    response = client.get("/api/tickets/", headers=auth_headers)
    assert response.status_code == 200
    assert len(response.json()) == 2

def test_get_ticket_by_id(client, auth_headers):
    create = client.post("/api/tickets/", json={"title": "Mi ticket"}, headers=auth_headers)
    ticket_id = create.json()["id"]

    response = client.get(f"/api/tickets/{ticket_id}", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["title"] == "Mi ticket"

def test_get_ticket_not_found(client, auth_headers):
    response = client.get(
        "/api/tickets/00000000-0000-0000-0000-000000000000",
        headers=auth_headers
    )
    assert response.status_code == 404

def test_update_ticket_status(client, auth_headers):
    create = client.post("/api/tickets/", json={"title": "Ticket"}, headers=auth_headers)
    ticket_id = create.json()["id"]

    response = client.patch(
        f"/api/tickets/{ticket_id}",
        json={"status": "in_progress"},
        headers=auth_headers
    )
    assert response.status_code == 200
    assert response.json()["status"] == "in_progress"

def test_filter_tickets_by_status(client, auth_headers):
    client.post("/api/tickets/", json={"title": "Abierto"}, headers=auth_headers)
    create = client.post("/api/tickets/", json={"title": "En progreso"}, headers=auth_headers)
    ticket_id = create.json()["id"]
    client.patch(f"/api/tickets/{ticket_id}", json={"status": "in_progress"}, headers=auth_headers)

    response = client.get("/api/tickets/?status=open", headers=auth_headers)
    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["title"] == "Abierto"

def test_delete_ticket_as_author(client, auth_headers):
    create = client.post("/api/tickets/", json={"title": "A borrar"}, headers=auth_headers)
    ticket_id = create.json()["id"]

    response = client.delete(f"/api/tickets/{ticket_id}", headers=auth_headers)
    assert response.status_code == 204

def test_delete_ticket_as_non_author(client, auth_headers, auth_headers2):
    # Usuario 1 crea el ticket
    create = client.post("/api/tickets/", json={"title": "No borrar"}, headers=auth_headers)
    ticket_id = create.json()["id"]

    # Usuario 2 intenta borrarlo
    response = client.delete(f"/api/tickets/{ticket_id}", headers=auth_headers2)
    assert response.status_code == 403

def test_add_comment(client, auth_headers):
    create = client.post("/api/tickets/", json={"title": "Ticket"}, headers=auth_headers)
    ticket_id = create.json()["id"]

    response = client.post(
        f"/api/tickets/{ticket_id}/comments/",
        json={"content": "Mi comentario"},
        headers=auth_headers
    )
    assert response.status_code == 201
    assert response.json()["content"] == "Mi comentario"

def test_delete_comment_as_non_author(client, auth_headers, auth_headers2):
    # Usuario 1 crea ticket y comentario
    create = client.post("/api/tickets/", json={"title": "Ticket"}, headers=auth_headers)
    ticket_id = create.json()["id"]
    comment = client.post(
        f"/api/tickets/{ticket_id}/comments/",
        json={"content": "Comentario"},
        headers=auth_headers
    )
    comment_id = comment.json()["id"]

    # Usuario 2 intenta borrar el comentario
    response = client.delete(
        f"/api/tickets/{ticket_id}/comments/{comment_id}",
        headers=auth_headers2
    )
    assert response.status_code == 403

def test_ticket_options(client, auth_headers):
    response = client.get("/api/tickets/meta/options", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "statuses" in data
    assert "priorities" in data
    assert len(data["statuses"]) == 4
    assert len(data["priorities"]) == 4